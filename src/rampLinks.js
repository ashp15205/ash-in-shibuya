// Local ties between the adapted Route 3 deck and the divided 246.
// The west frontage carriageway also needs a through connection past the ramp.
function curve(a, b, c, d) {
    return Array.from({ length: 17 }, (_, i) => {
        const t = i / 16, s = 1 - t;
        const value = (k) => a[k] * s ** 3 + 3 * b[k] * s * s * t + 3 * c[k] * s * t * t + d[k] * t ** 3;
        return [value(0), value(1)];
    });
}
export const rampLinks = [
    // Start the two half-width lanes on the deck normal, tangent to its centreline.
    { w: 5.9, points: curve([593.94, 130.53], [610, 129.7], [620, 117.5], [640, 116.5]) },
    { w: 5.9, points: curve([594.24, 136.37], [610, 135.56], [622, 148], [642, 145.93]) },
    { w: 11.7, points: curve([-899.46, 713.46], [-917, 719.94], [-948, 730.1], [-969, 736.65]) },
    { w: 10.55, points: curve([-882, 715.67], [-909, 724.8], [-946, 738.4], [-969, 736.65]) },
    { w: 13.7, points: curve([-969, 736.65], [-985, 736], [-994, 736.6], [-1011, 742.8]) },
    { w: 7.5, points: curve([-967, 726.43], [-985, 732.9], [-991, 735.55], [-1011, 742.8]) },
    { w: 5.1, points: curve([-902, 711.2], [-919, 717.3], [-938, 716.1], [-958, 723.2]) },
];
// The two western surface ways are split where the original data changes
// layer. Stitch at their real endpoint vertices rather than across the deck.
export const westThrough = [
    [-1009.06, 742.1],
    ...rampLinks[5].points.slice(1, -1).reverse(),
    [-969.43, 727.3],
];
