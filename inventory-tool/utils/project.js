import AsyncStorage from '@react-native-async-storage/async-storage';

const PROJECTS_KEY = 'inventory.projects';
const ACTIVE_PROJECT_KEY = 'inventory.activeProjectId';

export async function loadProjects() {
  try {
    const raw = await AsyncStorage.getItem(PROJECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveProjects(list) {
  await AsyncStorage.setItem(PROJECTS_KEY, JSON.stringify(list || []));
}

export async function createProject({ projectName, clientName }) {
  const list = await loadProjects();
  const p = {
    id: Date.now().toString(),
    projectName: (projectName || '').trim(),
    clientName: (clientName || '').trim(),
    createdAt: new Date().toISOString(),
  };
  list.push(p);
  await saveProjects(list);
  return p;
}

export async function setActiveProject(projectId) {
  await AsyncStorage.setItem(ACTIVE_PROJECT_KEY, String(projectId));
}

export async function getActiveProject() {
  const [list, activeId] = await Promise.all([
    loadProjects(),
    AsyncStorage.getItem(ACTIVE_PROJECT_KEY),
  ]);
  const proj = list.find(p => String(p.id) === String(activeId));
  return proj || null;
}
