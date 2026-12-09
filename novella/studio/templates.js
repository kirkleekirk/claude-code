// Built-in starter projects (loaded from /templates/<name>/project.json).
import * as P from './project.js';

export const TEMPLATES = [
  { id: 'demo', title: 'Tutorial: Starlight Café', about: 'A short story that shows off what Novella can do — open it and read the script.' },
];

/** Returns { project, files: Map(assetId -> Blob) } with a fresh project id. */
export async function loadTemplate(id) {
  const base = 'templates/' + id + '/';
  const res = await fetch(base + 'project.json');
  if (!res.ok) throw new Error('Could not load the template (are you offline?)');
  const project = await res.json();
  const files = new Map();
  await Promise.all(
    (project.assets || []).map(async (a) => {
      const r = await fetch(base + a.file);
      if (!r.ok) throw new Error('Missing template file ' + a.file);
      const blob = await r.blob();
      files.set(a.id, blob.type ? blob : new Blob([blob], { type: P.MIME[a.ext] || '' }));
      a.size = blob.size;
      delete a.file;
    })
  );
  for (const s of project.scripts) {
    if (s.file) {
      const r = await fetch(base + s.file);
      s.text = await r.text();
      delete s.file;
    }
  }
  project.id = P.uid('p');
  project.created = project.updated = Date.now();
  return { project: P.migrate(project), files };
}
