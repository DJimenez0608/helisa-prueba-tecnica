#!/usr/bin/env node
// Verifica docs/traceability/graph.json contra el repositorio. Sin dependencias.
//
//   node docs/traceability/check-graph.mjs            valida el grafo (exit 1 si hay errores)
//   node docs/traceability/check-graph.mjs --mermaid  imprime el grafo como Mermaid
//
// Comprueba que:
//   1. cada spec del grafo existe, está en el índice de specs/README.md y su historia la lista;
//   2. los criterios de aceptación (CA-n) del grafo son exactamente los de la spec;
//   3. cada ADR y cada dependsOn referenciado existe;
//   4. en las specs "implemented", cada archivo de code y de tests existe;
//   5. toda spec en specs/ aparece en el grafo.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const graph = JSON.parse(
  readFileSync(join(repositoryRoot, 'docs/traceability/graph.json'), 'utf8'),
);

if (process.argv.includes('--mermaid')) {
  console.log(renderMermaid(graph));
  process.exit(0);
}

const impactFlagIndex = process.argv.indexOf('--impact');
if (impactFlagIndex !== -1) {
  const changedFiles = process.argv.slice(impactFlagIndex + 1);
  if (changedFiles.length === 0) {
    console.error('Uso: --impact <archivo> [<archivo> ...]  (rutas relativas a la raíz del repositorio)');
    process.exit(2);
  }
  console.log(JSON.stringify(computeImpact(graph, changedFiles), null, 2));
  process.exit(0);
}

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);

const specsIndex = readFileSync(join(repositoryRoot, 'specs/README.md'), 'utf8');
const adrIds = new Set(
  readdirSync(join(repositoryRoot, 'docs/adr'))
    .map((name) => name.match(/^(\d{4})-.+\.md$/)?.[1])
    .filter(Boolean),
);

for (const [specId, spec] of Object.entries(graph.specs)) {
  const specPath = join(repositoryRoot, spec.file);
  if (!existsSync(specPath)) {
    fail(`${specId}: no existe ${spec.file}`);
    continue;
  }
  if (!specsIndex.includes(`(${spec.file.replace('specs/', '')})`)) {
    fail(`${specId}: falta en el índice de specs/README.md`);
  }

  const story = graph.stories.find((candidate) => candidate.id === spec.story);
  if (!story?.specs.includes(specId)) {
    fail(`${specId}: la historia ${spec.story} no lo lista en stories[].specs`);
  }

  const criteriaInSpec = [...readFileSync(specPath, 'utf8').matchAll(/^- \*\*(CA-\d+)/gm)].map(
    (match) => match[1],
  );
  const criteriaInGraph = Object.keys(spec.acceptance);
  for (const criterion of criteriaInSpec) {
    if (!criteriaInGraph.includes(criterion)) fail(`${specId}: ${criterion} está en la spec pero no en el grafo`);
  }
  for (const criterion of criteriaInGraph) {
    if (!criteriaInSpec.includes(criterion)) fail(`${specId}: ${criterion} está en el grafo pero no en la spec`);
  }

  for (const [criterion, layer] of Object.entries(spec.acceptance)) {
    if (!spec.tests[layer]?.length) {
      fail(`${specId}: ${criterion} es ${layer} pero tests.${layer} está vacío`);
    }
  }

  for (const adrId of spec.adrs) {
    if (!adrIds.has(adrId)) fail(`${specId}: no existe el ADR ${adrId}`);
  }
  for (const dependency of spec.dependsOn) {
    if (!graph.specs[dependency]) fail(`${specId}: dependsOn desconocido ${dependency}`);
  }

  const referencedFiles = [...spec.code, ...spec.tests.unit, ...spec.tests.e2e];
  const missingFiles = referencedFiles.filter((file) => !existsSync(join(repositoryRoot, file)));
  if (spec.status === 'implemented') {
    for (const file of missingFiles) fail(`${specId}: no existe ${file}`);
  } else if (missingFiles.length > 0) {
    warnings.push(`${specId} (${spec.status}): ${missingFiles.length} de ${referencedFiles.length} archivos por crear`);
  }
}

const specFilesOnDisk = readdirSync(join(repositoryRoot, 'specs'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((directory) =>
    readdirSync(join(repositoryRoot, 'specs', directory.name)).map((name) =>
      relative(repositoryRoot, join(repositoryRoot, 'specs', directory.name, name)),
    ),
  );
const specFilesInGraph = new Set(Object.values(graph.specs).map((spec) => spec.file));
for (const file of specFilesOnDisk) {
  if (!specFilesInGraph.has(file)) fail(`${file}: existe en specs/ pero no está en el grafo`);
}

for (const warning of warnings) console.warn(`aviso: ${warning}`);
if (errors.length > 0) {
  for (const error of errors) console.error(`error: ${error}`);
  console.error(`\n${errors.length} error(es) en el grafo de trazabilidad.`);
  process.exit(1);
}
console.log(`Grafo de trazabilidad válido: ${Object.keys(graph.specs).length} specs, ${graph.stories.length} historias.`);

/**
 * Dado un conjunto de archivos modificados, devuelve las specs que los referencian (directas),
 * las specs que dependen de ellas (transitivas) y los tests que conviene correr.
 */
function computeImpact({ specs }, changedFiles) {
  const directSpecIds = Object.entries(specs)
    .filter(([, spec]) =>
      changedFiles.some(
        (file) =>
          file === spec.file ||
          spec.code.includes(file) ||
          spec.tests.unit.includes(file) ||
          spec.tests.e2e.includes(file),
      ),
    )
    .map(([specId]) => specId);

  const affectedSpecIds = new Set(directSpecIds);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [specId, spec] of Object.entries(specs)) {
      if (!affectedSpecIds.has(specId) && spec.dependsOn.some((dependency) => affectedSpecIds.has(dependency))) {
        affectedSpecIds.add(specId);
        grew = true;
      }
    }
  }

  const testsOfLayer = (layer) => [
    ...new Set([...affectedSpecIds].flatMap((specId) => specs[specId].tests[layer])),
  ].filter((file) => existsSync(join(repositoryRoot, file)));

  return {
    changedFiles,
    directSpecs: directSpecIds,
    dependentSpecs: [...affectedSpecIds].filter((specId) => !directSpecIds.includes(specId)),
    pendingSpecs: [...affectedSpecIds].filter((specId) => specs[specId].status !== 'implemented'),
    unitTestsToRun: testsOfLayer('unit').map((file) => file.replace('back-end/', '')),
    e2eTestsToRun: testsOfLayer('e2e').map((file) => file.replace('back-end/', '')),
    unmatched: directSpecIds.length === 0,
  };
}

function renderMermaid({ stories, specs }) {
  const nodeName = (specId) => specId.replace(/[^a-zA-Z0-9]/g, '_');
  const lines = ['flowchart LR'];
  for (const story of stories) {
    lines.push(`  ${story.id.replace('-', '')}["${story.id} · ${story.title}"]`);
  }
  for (const [specId, spec] of Object.entries(specs)) {
    const marker = spec.status === 'implemented' ? '' : ' (pendiente)';
    lines.push(`  ${nodeName(specId)}["${specId.split('/')[1]}${marker}"]`);
  }
  for (const story of stories) {
    for (const specId of story.specs) {
      lines.push(`  ${story.id.replace('-', '')} --> ${nodeName(specId)}`);
    }
  }
  for (const [specId, spec] of Object.entries(specs)) {
    for (const dependency of spec.dependsOn) {
      lines.push(`  ${nodeName(specId)} -. depende de .-> ${nodeName(dependency)}`);
    }
  }
  const adrIds = [...new Set(Object.values(specs).flatMap((spec) => spec.adrs))].sort();
  for (const adrId of adrIds) lines.push(`  adr${adrId}{{"ADR-${adrId}"}}`);
  for (const [specId, spec] of Object.entries(specs)) {
    for (const adrId of spec.adrs) lines.push(`  ${nodeName(specId)} --- adr${adrId}`);
  }
  return lines.join('\n');
}
