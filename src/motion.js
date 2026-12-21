import { dist, mix } from './geometry.js';
// Distance along a surveyed polyline, in metres. Keep velocity constant through bends.
export function route(points) {
    const marks = [0];
    for (let i = 1; i < points.length; i++)
        marks.push(marks[i - 1] + dist(points[i - 1], points[i]));
    const length = marks[marks.length - 1];
    function at(distance) {
        let a = 0, b = marks.length - 1;
        while (b - a > 1) {
            const m = (a + b) >> 1;
            if (marks[m] < distance)
                a = m;
            else
                b = m;
        }
        const t = (distance - marks[a]) / (marks[b] - marks[a] || 1);
        return [mix(points[a][0], points[b][0], t), mix(points[a][1], points[b][1], t)];
    }
    return { at, length, marks };
}
