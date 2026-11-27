export const emptyFarmData = () => ({ farms: [], tasks: {}, queue: [], archive: [] });

function replace(rows, key, row) {
  return rows.some((value) => value[key] === row[key])
    ? rows.map((value) => value[key] === row[key] ? row : value)
    : [row, ...rows];
}

export function farmView(data) {
  let farms = data.farms;
  const tasks = { ...data.tasks };
  for (const { resource, input } of data.queue) {
    const { action, id, farmId, revision, name, district, areaAcres, title, due, status } = input;
    if (resource === "farms") {
      farms = action === "remove" ? farms.filter((farm) => farm.id !== id)
        : replace(farms, "id", { id, name, district, areaAcres, revision: (revision ?? -1) + 1 });
    } else {
      const list = tasks[farmId] ?? [];
      tasks[farmId] = action === "create"
        ? replace(list, "_id", { _id: id, title, due, status: "pending", revision: 0 })
        : list.map((task) => task._id === id ? { ...task, status, revision: revision + 1 } : task);
    }
  }
  return { farms, tasks };
}

export function acknowledge(data, entry, result) {
  const next = { ...data, queue: data.queue.filter((item) => item.operation !== entry.operation) };
  if (entry.resource === "tasks") next.tasks = { ...data.tasks, [entry.input.farmId]: result.tasks };
  else if (entry.input.action === "remove") {
    next.farms = data.farms.filter(({ id }) => id !== entry.input.id);
    next.tasks = { ...data.tasks };
    delete next.tasks[entry.input.id];
  } else next.farms = replace(data.farms, "id", result.farm);
  return next;
}

export function archiveConflict(data, entry) {
  const { input, current, failure, resource } = entry;
  const related = (item) => item.resource === resource && item.input.id === input.id ||
    (resource === "farms" && failure === "conflict" && !current && item.input.farmId === input.id);
  const next = { ...data,
    queue: data.queue.filter((item) => !related(item)),
    archive: [...data.archive, ...data.queue.filter(related).map((item) => ({ ...item, current, reason: failure }))],
  };
  if (failure !== "conflict") return next;
  if (resource === "farms") {
    next.farms = current ? replace(data.farms, "id", current) : data.farms.filter(({ id }) => id !== input.id);
  } else {
    const list = data.tasks[input.farmId] ?? [];
    next.tasks = { ...data.tasks, [input.farmId]: current ? replace(list, "_id", current) : list.filter(({ _id }) => _id !== input.id) };
  }
  return next;
}
