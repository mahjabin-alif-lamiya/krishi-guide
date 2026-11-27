import ranges from "../data/cropAdvisorRanges.json" with { type: "json" };
import { cropAdvisorInputs } from "./cropAdvisorInputs.js";

export function assessCropInputs(values) {
  const names = Object.keys(cropAdvisorInputs);
  const crops = Object.entries(ranges).map(([crop, limits]) => ({
    crop,
    unmatched: names.filter((name) => {
      const [min, max] = limits[name];
      return values[name] < min || values[name] > max;
    }),
  }));
  const unsupported = names.filter((name) => crops.every(({ unmatched }) => unmatched.includes(name)));
  return {
    unsupported,
    matchingCrops: crops.filter(({ unmatched }) => !unmatched.length).map(({ crop }) => crop),
  };
}
