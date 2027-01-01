import { randomInt } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { digest, pilot, poolFor } from "./renal.mjs";

// Check the source group before distributing a form. The viewer checks the full pose on import.
export function reviewScene(panel, query, bytes) {
  const q = panel.queries.find((row) => row.id === query);
  if (!q || bytes.length > 256000) throw Error("Unknown query or oversized scene");
  const scene = JSON.parse(bytes);
  const catalogue = JSON.parse(readFileSync(panel.inputs[q.from].file));
  if (
    scene?.schema !== "anatomia.scene.v1" ||
    scene.version !== "HRA United v1.10" ||
    scene.frame !== "atlas-mm-Z-up" ||
    scene.body !== q.from ||
    scene.catalogue !== digest(JSON.stringify(catalogue))
  ) {
    throw Error("Export the source scene from the matching United catalogue");
  }
  const group = catalogue.concepts[scene.target];
  const members = group?.meshes ?? (Object.hasOwn(catalogue.meshes, scene.target) ? [scene.target] : []);
  const shown = scene.isolated && scene.selected
    ? [scene.selected]
    : [...new Set([...(group?.initial ?? members), ...(scene.selected ? [scene.selected] : [])])]
        .filter((key) => members.length === 1 || key !== catalogue.frame.skin || key === scene.selected);
  const direction = scene.pose?.direction;
  if (
    !Array.isArray(direction) || direction.length !== 3 || !direction.every(Number.isFinite) ||
    Math.abs(Math.hypot(...direction) - 1) > 1e-6 || Math.abs(direction[2]) > Math.cos(0.12) + 1e-6 ||
    !Number.isFinite(scene.pose.zoom) || scene.pose.zoom < 0 || scene.pose.zoom > 1 ||
    ![scene.isolated, scene.zoomed, scene.outline].every((v) => typeof v === "boolean") ||
    (scene.isolated && scene.zoomed)
  ) throw Error("Invalid scene framing");
  if (
    typeof scene.target !== "string" ||
    (scene.selected !== null && !members.includes(scene.selected)) ||
    !Array.isArray(scene.visible) || JSON.stringify(scene.visible) !== JSON.stringify(shown) ||
    !q.source.every((key) => members.includes(key) && scene.visible.includes(key) && shown.includes(key))
  ) {
    throw Error("The view must show every source mesh. Open its specific group before exporting.");
  }
  return digest(bytes);
}

export function packet(panel, query, scene, slot) {
  const q = panel.queries.find((q) => q.id === query);
  if (!q || !["A", "B", "C"].includes(slot) || !/^[a-f0-9]{64}$/.test(scene)) throw Error("Invalid task");
  const candidates = poolFor(panel, q).map((r) => r.key);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const task = digest(JSON.stringify([panel, query, scene]));
  const schema = panel.status === "fixture" ? "anatomia.fixture.v1" : "anatomia.decision.v1";
  return { schema, task, scene, slot, source: q.source, candidates };
}

export function record(task, decision) {
  const { status, keys, reason } = decision;
  if (
    decision.task !== task.task ||
    decision.slot !== task.slot ||
    decision.scene !== task.scene ||
    decision.schema !== task.schema ||
    !["set", "absent", "unresolved", "out-of-scope"].includes(status) ||
    !Array.isArray(keys) ||
    keys.some((k) => !task.candidates.includes(k)) ||
    new Set(keys).size !== keys.length ||
    (status === "set") !== !!keys.length ||
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.length > 500
  ) {
    throw Error("Invalid review record");
  }
  return {
    schema: task.schema,
    task: task.task,
    slot: task.slot,
    scene: task.scene,
    status,
    keys: [...keys].sort(),
    reason,
  };
}

export function reconcile(panel, query, scene, submissions) {
  const history = { A: [], B: [], C: [] };
  for (const decision of submissions) {
    const checked = record(packet(panel, query, scene, decision.slot), decision);
    if (checked.slot === "C" && (!history.A.length || !history.B.length)) {
      throw Error("Both independent records are needed first");
    }
    if (checked.slot !== "C" && history.C.length) {
      throw Error("Review changed after arbitration. Start a new comparison with the revised records.");
    }
    history[checked.slot].push(checked);
  }
  const [a, b, c] = Object.values(history).map((rows) => rows.at(-1));
  const agreement = !a || !b ? null : a.status === b.status && JSON.stringify(a.keys) === JSON.stringify(b.keys);
  if (c && agreement) throw Error("Arbitration cannot replace an agreed decision");
  return {
    query,
    history,
    agreement,
    missing: ["A", "B"].filter((k) => !history[k].length),
    outcome: c ?? (agreement ? a : null),
  };
}

function form(task) {
  return `<!doctype html><meta charset="utf-8"><title>Independent review</title>
<style>body{font:17px/1.5 system-ui;max-width:48rem;margin:auto;padding:2rem;color:#15353a;overflow-wrap:anywhere}
label,button,select{display:block;padding:.6rem;font:inherit}label:hover{background:#edf5f4}</style>
<h1>Independent anatomical review</h1><p>Compare the source keys with the available target set in the supplied atlas. Keep personal data out of this form.</p>
<p id="source"></p><form><fieldset><legend>Target meshes</legend><div id="options"></div></fieldset>
<label>Decision<select required name="status"><option value="">Choose…</option><option>set</option><option>absent</option><option>unresolved</option><option>out-of-scope</option></select></label>
<label>Reason <textarea name="reason" required maxlength="500"></textarea></label><button>Download local record</button></form>
<script>
const task = ${JSON.stringify(task).replaceAll("<", "\\u003c")};
document.getElementById("source").textContent=task.source.join(", ")+" · Scene SHA-256 "+task.scene;
for(const key of task.candidates){
 const label=document.createElement("label"), box=document.createElement("input");
 box.type="checkbox"; box.value=key; box.name="keys";label.append(box,key);
 document.getElementById("options").append(label);
}
document.querySelector("form").onsubmit=e=>{
 e.preventDefault();const fields=new FormData(e.target);
 const status=fields.get("status"),keys=fields.getAll("keys"),reason=fields.get("reason").trim();
 if((status==="set")!==!!keys.length||!reason)return alert("Check the selected meshes and reason.");
 const {schema,task:id,slot,scene}=task;
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([JSON.stringify({schema,task:id,scene,slot,status,keys,reason})],{type:"application/json"}));
 a.download=id+"-"+slot+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
</script>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, query, file, ...args] = process.argv.slice(2);
  const panel = pilot();
  const scene = reviewScene(panel, query, readFileSync(file));
  if (mode === "prepare") {
    const [slot, output] = args;
    writeFileSync(output, form(packet(panel, query, scene, slot)), { flag: "wx" });
  } else if (mode === "compare") {
    console.log(
      JSON.stringify(
        reconcile(
          panel,
          query,
          scene,
          args.map((f) => JSON.parse(readFileSync(f))),
        ),
        null,
        2,
      ),
    );
  } else throw Error("Use prepare or compare");
}
