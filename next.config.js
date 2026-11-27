/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  outputFileTracingIncludes: {
    "/api/crop-detection": [
      "./ml/crop_detection/predict.py",
      "./ml/crop_detection/preprocessing/prepare.py",
      "./ml/crop_detection/training/train.py",
      "./ml/crop_detection/models/classes.json",
      "./ml/crop_detection/models/crop_detection.joblib",
    ],
    "/api/crop-advisor": [
      "./ml/crop_recommendation/predict.py",
      "./ml/crop_recommendation/models/crop_recommendation_rf.joblib",
    ],
  },
};

module.exports = nextConfig;
