const transitions = {
  pending: ["in-progress", "done", "skipped"],
  "in-progress": ["done", "skipped"],
  done: [],
  skipped: [],
};

function canChangeStatus(current, next) {
  return Object.hasOwn(transitions, current) && transitions[current].includes(next);
}

module.exports = { canChangeStatus };
