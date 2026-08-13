// Dictionary of tool name -> { label, run(lib, input) }.
// Add new tools here; the UI reads this dictionary directly.
export const TOOLS = {
    unkarnify: {
        label: "unkarnify",
        placeholder: "e.g. 10/(w W) U bAdj -10",
        run: (lib, input) => lib.unkarnify(input),
    },
    karnify: {
        label: "karnify",
        placeholder: "e.g. 1,0 / 2,-1 / 0,3 / 0,-3 / -2,1 / -1,0",
        run: (lib, input) => lib.karnify(input),
    },
    rate: {
        label: "rate alg",
        placeholder: "e.g. 10 u d' u W' u' d u' -10",
        run: (lib, input) => {
            const { score, sliceStart } = lib.rateAlg(input);
            const pref = sliceStart === "/" ? "You should upslice the alg."
                : sliceStart === "\\" ? "You should downslice the alg."
                    : "You could probably either upslice or downslice the alg.";
            return `Alg rating: ${score.toFixed(2)}\n${pref}`;
        },
    },
};
