export function readPlanCrop(value) {
  return typeof value === "string" && /^[a-z]{1,24}$/.test(value) ? value : null;
}

export function cropPlanLink(path, crop) {
  const cropId = readPlanCrop(crop);
  return cropId ? `${path}?crop=${cropId}` : path;
}

export function planCropName(advisor, crop) {
  return crop && Object.hasOwn(advisor.crops, crop) ? advisor.crops[crop] : null;
}
