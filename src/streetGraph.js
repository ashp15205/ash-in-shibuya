import { rampLinks, westThrough } from './rampLinks.js';
import { dist } from './geometry.js';
const cityLimit = () => 1500;
const ebisu = { x: 732, z: 1138, r: .421 };
const approach = [99, 191].map(d => [
    ebisu.x + 14 * Math.cos(ebisu.r) - d * Math.sin(ebisu.r),
    ebisu.z - 14 * Math.sin(ebisu.r) - d * Math.cos(ebisu.r)
]);
// Connect only shared vertices. A plan-view intersection alone does not
// imply a public connection. The station access is a local game adaptation.
export function streetGraph(data, tags, car, clear = (_p) => true) {
    const footpaths = tags.foot;
    const nodes = new Map();
    function node(p) {
        const key = p.join(',');
        let n = nodes.get(key);
        if (!n)
            nodes.set(key, (n = { p, links: new Map() }));
        return n;
    }
    const exclude = new Set(car ? tags.noCars : tags.noFoot);
    function add(path, directed, weight, check = false) {
        for (let i = 1; i < path.length; i++) {
            const a = path[i - 1], b = path[i], len = dist(a, b);
            if (!len || Math.hypot(...a) > cityLimit(...a) || Math.hypot(...b) > cityLimit(...b))
                continue;
            if (check) {
                const samples = Math.ceil(len);
                let blocked = false;
                for (let k = 0; k <= samples; k++) {
                    if (!clear([a[0] + ((b[0] - a[0]) * k) / samples, a[1] + ((b[1] - a[1]) * k) / samples])) {
                        blocked = true;
                        break;
                    }
                }
                if (blocked)
                    continue;
            }
            const steps = Math.ceil(len / 10);
            let prev;
            for (let j = 0; j <= steps; j++) {
                const p = !j
                    ? a
                    : j === steps
                        ? b
                        : [a[0] + ((b[0] - a[0]) * j) / steps, a[1] + ((b[1] - a[1]) * j) / steps];
                const next = node(p);
                if (prev) {
                    const cost = (len * weight) / steps;
                    prev.links.set(next, cost);
                    if (!directed)
                        next.links.set(prev, cost);
                }
                prev = next;
            }
        }
    }
    const [ax, az] = approach[0], dx = -Math.sin(ebisu.r), dz = -Math.cos(ebisu.r);
    const access = [...approach];
    for (const [id, width, , points] of data.axes) {
        if (exclude.has(id))
            continue;
        const path = [];
        for (const [i, p] of points.entries()) {
            if (i && id === 1481615539) {
                const [x, z] = points[i - 1], u = p[0] - x, v = p[1] - z;
                const s = ((x - ax) * v - (z - az) * u) / (dx * v - dz * u);
                if (s > 0 && s < dist(approach[0], approach[1])) {
                    const join = [ax + s * dx, az + s * dz];
                    path.push(join);
                    access.splice(1, 0, join);
                }
            }
            if (id === 922476299 && i === 1)
                path.push(rampLinks[0].points[16]);
            if (id === 284075894 && i === 3)
                path.push(rampLinks[1].points[16]);
            path.push(p);
        }
        const reverse = data.oneWay[id] === '-1' || tags.reverse.includes(id);
        add(reverse ? path.reverse() : path, car && (reverse || id in data.oneWay), car ? (width < 4.5 ? 1.4 : 1) : 1.35);
    }
    add(access, false, 1);
    if (car) {
        const deck = data.expressway.route.map(([x, z]) => [x, z]);
        const east = deck[0], west = deck[deck.length - 1];
        add(deck, false, 1);
        add([east, ...rampLinks[0].points], true, 1);
        add([...rampLinks[1].points.slice().reverse(), east], true, 1);
        add(westThrough, true, 1);
        add([west, ...rampLinks[2].points, ...rampLinks[4].points.slice(1), [-1009.06, 742.1]], false, 1);
        add([[-884.48, 716.53], ...rampLinks[3].points.slice(1)], true, 1);
    }
    // Scramble Square forecourts join the pavement at the foot
    // of the station. Test the last walk against the live collision grid.
    if (!car) {
        add([[178.145, 198.25], [151.2, 167.93]], false, 1, true);
        add([[135.96857142857144, 78.60285714285713], [148, 83], [150, 87.8]], false, 1, true);
    }
    if (!car)
        for (const path of footpaths)
            add(path, false, 1, true);
    // A* with an indexed-by-cost binary heap. Allow short endpoint walks
    // from gates and parking areas. Never link disconnected components.
    function route(from, to) {
        const costs = new Map(), back = new Map();
        const heap = [];
        function offer(n, g, parent) {
            if (g >= (costs.get(n) ?? Infinity))
                return;
            costs.set(n, g);
            if (parent)
                back.set(n, parent);
            const f = g + dist(n.p, to);
            let i = heap.length;
            while (i && heap[(i - 1) >> 1][0] > f) {
                heap[i] = heap[(i - 1) >> 1];
                i = (i - 1) >> 1;
            }
            heap[i] = [f, n];
        }
        let best = Infinity, end;
        const reach = car ? 65 : 35;
        for (const n of nodes.values()) {
            if (Math.abs(n.p[0] - from[0]) > reach)
                continue;
            const d = dist(n.p, from);
            if (d <= reach)
                offer(n, d * 6);
        }
        while (heap.length) {
            const [f, n] = heap[0], last = heap.pop();
            if (f >= best)
                break;
            if (heap.length) {
                let i = 0;
                while (i * 2 + 1 < heap.length) {
                    let k = i * 2 + 1;
                    if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0])
                        k++;
                    if (heap[k][0] >= last[0])
                        break;
                    heap[i] = heap[k];
                    i = k;
                }
                heap[i] = last;
            }
            const g = costs.get(n), d = dist(n.p, to);
            if (f > g + d)
                continue;
            if (d <= reach && g + 6 * d < best) {
                best = g + 6 * d;
                end = n;
            }
            for (const [next, w] of n.links)
                offer(next, g + w, n);
        }
        const path = [];
        while (end) {
            path.push(end.p);
            end = back.get(end);
        }
        return path.reverse();
    }
    return { route, nodes };
}
