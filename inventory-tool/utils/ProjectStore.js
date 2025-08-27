import { getData, saveData } from "./storage";

const KEY = "projects";

export async function listProjects() {
  const v = await getData(KEY);
  return Array.isArray(v) ? v : [];
}

export async function addProject(p) {
  const all = await listProjects();
  all.push(p);
  await saveData(KEY, all);
}

export async function updateProject(patch) {
  const all = await listProjects();
  const i = all.findIndex(function (x) { return x.id === patch.id; });
  if (i >= 0) {
    all[i] = Object.assign({}, all[i], patch);
    await saveData(KEY, all);
  }
}
