import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const LIMITS = Object.freeze({
  depth: 48,
  values: 2e4,
  nodes: 1e3,
  expressionDepth: 24,
  expressionNodes: 256,
  string: 16384,
  array: 1e3,
  stateKeys: 128,
  evaluationSteps: 2048
});
class RichValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "RichValidationError";
  }
}
const fail = (message) => {
  throw new RichValidationError(message);
};
const forbidden = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]);
function assertSafeJsonKey(key2) {
  if (forbidden.has(key2)) throw new Error("Unsafe JSON key");
}
const TONES = [
  "default",
  "muted",
  "success",
  "warning",
  "danger",
  "info",
  "accent"
];
const BRIGHT_TONES = [
  "muted",
  "success",
  "warning",
  "danger",
  "info",
  "accent"
];
const sensitive = /(?:^|[_-])(?:passw(?:or)?d|secret|token|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|recovery[_-]?code|credit[_-]?card|cvv|ssn)(?:$|[_-])/i;
const SAFE_IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;
const ICON_NAME_RE = /^[a-zA-Z][a-zA-Z0-9-]{0,63}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
function isCalendarDate(value) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(2e3, month - 1, day));
  date.setUTCFullYear(year);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
function assertSafeIdentifier(key2, path) {
  if (!SAFE_IDENT_RE.test(key2) || forbidden.has(key2))
    fail(path ? `${path}: Unsafe key: ${key2}` : `Unsafe key: ${key2}`);
}
function assertSafeKey(key2, path) {
  if (!SAFE_IDENT_RE.test(key2) || forbidden.has(key2) || sensitive.test(key2))
    fail(path ? `${path}: Unsafe key: ${key2}` : `Unsafe key: ${key2}`);
}
const RICH_IMAGE_PROXY_RE = /^\/dsh-rich-content\/image\?id=[0-9a-f]{32}$/;
function isRichImageProxyUrl(value) {
  return typeof value === "string" && RICH_IMAGE_PROXY_RE.test(value);
}
function assertSafeUrl(value, path) {
  const prefix = path ? `${path}: ` : "";
  if (isRichImageProxyUrl(value)) return;
  if (value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value))
    fail(`${prefix}Invalid URL`);
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return fail(`${prefix}Invalid URL`);
  }
  if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password)
    fail(`${prefix}URL protocol or credentials forbidden`);
}
function jsonClone(input) {
  let count = 0;
  let characters = 0;
  const seen = /* @__PURE__ */ new WeakSet();
  function visit(value, depth, path) {
    if (++count > LIMITS.values || depth > LIMITS.depth)
      fail(`${path}: Document budget exceeded`);
    if (value === null || typeof value === "boolean") return value;
    if (typeof value === "number") {
      if (!Number.isFinite(value)) fail(`${path}: Non-finite number`);
      return value;
    }
    if (typeof value === "string") {
      characters += value.length;
      if (value.length > LIMITS.string || characters > 1e6)
        fail(`${path}: String budget exceeded`);
      return value;
    }
    if (typeof value !== "object")
      return fail(`${path}: Only JSON values allowed`);
    if (seen.has(value)) fail(`${path}: Cycles or shared objects forbidden`);
    seen.add(value);
    if (Array.isArray(value)) {
      if (Object.getPrototypeOf(value) !== Array.prototype || Object.getOwnPropertySymbols(value).length)
        fail(`${path}: Invalid array prototype or symbols`);
      if (value.length > LIMITS.array) fail(`${path}: Array too long`);
      const descriptors = Object.getOwnPropertyDescriptors(value);
      if (Object.keys(descriptors).length !== value.length + 1)
        fail(`${path}: Invalid array properties`);
      return Array.from({ length: value.length }, (_, i) => {
        const d = descriptors[String(i)];
        if (!d || !("value" in d))
          return fail(`${path}[${i}]: Sparse arrays or accessors forbidden`);
        return visit(d.value, depth + 1, `${path}[${i}]`);
      });
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null)
      fail(`${path}: Non-plain object`);
    if (Object.getOwnPropertySymbols(value).length)
      fail(`${path}: Symbols forbidden`);
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, d] of Object.entries(
      Object.getOwnPropertyDescriptors(value)
    )) {
      if (forbidden.has(k)) fail(`${path}.${k}: Forbidden object key`);
      characters += k.length;
      if (k.length > LIMITS.string || characters > 1e6)
        fail(`${path}.${k}: String budget exceeded`);
      if (!("value" in d) || !d.enumerable)
        fail(`${path}.${k}: Accessors or hidden fields forbidden`);
      out[k] = visit(d.value, depth + 1, `${path}.${k}`);
    }
    return out;
  }
  return visit(input, 0, "$");
}
function obj(v, path = "$") {
  if (!v || typeof v !== "object" || Array.isArray(v))
    fail(`${path}: Expected object`);
  return v;
}
function fields(v, required, optional = [], path = "$") {
  for (const k of required)
    if (!Object.hasOwn(v, k)) fail(`${path}: Missing ${k}`);
  const allowed = /* @__PURE__ */ new Set([...required, ...optional]);
  for (const k of Object.keys(v))
    if (!allowed.has(k))
      fail(
        `${path}: Unknown field: ${k} (allowed: ${[...allowed].join(", ")})`
      );
}
function str(v, path = "$") {
  if (typeof v !== "string") fail(`${path}: Expected string`);
}
function num(v, min = -1e12, max = 1e12, path = "$") {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    fail(`${path}: Number out of bounds (${min}..${max})`);
}
function scalar(v, path = "$") {
  if (v !== null && !["string", "number", "boolean"].includes(typeof v))
    fail(`${path}: Expected scalar`);
  if (typeof v === "number") num(v, -1e12, 1e12, path);
}
function arr(v, fn, path = "$") {
  if (!Array.isArray(v)) fail(`${path}: Expected array`);
  v.forEach(fn);
}
function choice(v, options, path = "$") {
  if (typeof v !== "string" || !options.includes(v))
    fail(
      `${path}: Invalid enum value ${JSON.stringify(v)} (expected: ${options.join(", ")})`
    );
}
function key(v, path = "$") {
  str(v, path);
  assertSafeKey(v, path);
}
function ident(v, path = "$") {
  str(v, path);
  assertSafeIdentifier(v, path);
}
function iconName(v, path = "$", label = "icon") {
  str(v, path);
  if (!ICON_NAME_RE.test(v) || forbidden.has(v))
    fail(`${path}: Invalid ${label}`);
}
function url(v, path = "$") {
  str(v, path);
  assertSafeUrl(v, path);
}
function galleryImage(v, path = "$") {
  if (typeof v === "string") {
    url(v, path);
    return;
  }
  const item = obj(v, path);
  fields(item, ["src", "alt"], ["caption"], path);
  url(item.src, `${path}.src`);
  str(item.alt, `${path}.alt`);
  if (item.caption !== void 0) str(item.caption, `${path}.caption`);
}
function captionedImage(v, path = "$") {
  const item = obj(v, path);
  fields(item, ["src", "alt"], ["caption"], path);
  url(item.src, `${path}.src`);
  str(item.alt, `${path}.alt`);
  if (item.caption !== void 0) str(item.caption, `${path}.caption`);
}
function scalarKey(value) {
  return `${typeof value}:${JSON.stringify(value)}`;
}
function optionSet(values) {
  return [...new Set(values.map(scalarKey))].sort();
}
function sameStateDomain(left, right) {
  if (left.kind !== right.kind) return false;
  switch (left.kind) {
    case "boolean":
      return true;
    case "date":
      return true;
    case "number": {
      const other = right;
      return left.min === other.min && left.max === other.max && left.step === other.step;
    }
    case "option": {
      const a = optionSet(left.values);
      const b = optionSet(right.values);
      return a.length === b.length && a.every((value, i) => value === b[i]);
    }
    case "string": {
      const other = right;
      const a = left.ids ? [...left.ids].sort() : void 0;
      const b = other.ids ? [...other.ids].sort() : void 0;
      if (!a || !b) return a === b;
      return a.length === b.length && a.every((id, i) => id === b[i]);
    }
  }
}
function stateValueFits(domain, value) {
  switch (domain.kind) {
    case "boolean":
      return typeof value === "boolean";
    case "number": {
      if (typeof value !== "number" || !Number.isFinite(value)) return false;
      if (Math.abs(value) > 1e12) return false;
      if (domain.min !== void 0 && value < domain.min) return false;
      if (domain.max !== void 0 && value > domain.max) return false;
      if (domain.step) {
        const steps = (value - (domain.min ?? 0)) / domain.step;
        const tol = Math.min(
          1e-5,
          Math.max(1e-7, Math.abs(steps) * Number.EPSILON * 4)
        );
        if (!Number.isFinite(steps) || Math.abs(steps - Math.round(steps)) > tol)
          return false;
      }
      return true;
    }
    case "option":
      return domain.values.some((option) => option === value);
    case "string":
      if (typeof value !== "string" || value.length > LIMITS.string)
        return false;
      return !domain.ids || domain.ids.includes(value);
    case "date":
      return typeof value === "string" && (value === "" || isCalendarDate(value));
  }
}
function domainOfControl(control) {
  switch (control.kind) {
    case "boolean":
      return { kind: "boolean" };
    case "option":
      return { kind: "option", values: control.values ?? [] };
    case "number":
      return {
        kind: "number",
        min: control.min,
        max: control.max,
        step: control.step
      };
    case "string":
      return control.inputType === "date" ? { kind: "date" } : { kind: "string", ids: control.ids };
  }
}
const OP_ARITY = Object.freeze({
  add: [2, 32],
  sub: [2, 2],
  mul: [2, 32],
  div: [2, 2],
  mod: [2, 2],
  pow: [2, 2],
  min: [1, 32],
  max: [1, 32],
  abs: [1, 1],
  round: [1, 2],
  floor: [1, 1],
  ceil: [1, 1],
  eq: [2, 2],
  ne: [2, 2],
  gt: [2, 2],
  gte: [2, 2],
  lt: [2, 2],
  lte: [2, 2],
  and: [2, 32],
  or: [2, 32],
  not: [1, 1],
  concat: [1, 32],
  format: [1, 32],
  if: [3, 3],
  coalesce: [2, 32],
  clamp: [3, 3],
  fixed: [1, 2]
});
const TRUSTED_EXPRS = /* @__PURE__ */ new WeakSet();
function markExprTrusted(v) {
  if (typeof v !== "object" || v === null || TRUSTED_EXPRS.has(v)) return;
  const o = v;
  if (Array.isArray(o.args)) {
    for (const arg of o.args) markExprTrusted(arg);
    Object.freeze(o.args);
  }
  Object.freeze(o);
  TRUSTED_EXPRS.add(o);
}
function validateClonedExpr(input, basePath = "$") {
  let count = 0;
  function visit(v, depth, path) {
    if (++count > LIMITS.expressionNodes || depth > LIMITS.expressionDepth)
      fail(`${path}: Expression budget exceeded`);
    if (v === null || typeof v !== "object") {
      scalar(v, path);
      if (typeof v === "string" && v.length > LIMITS.string)
        fail(`${path}: String too long`);
      return;
    }
    const o = obj(v, path);
    if (Object.hasOwn(o, "state")) {
      fields(o, ["state"], [], path);
      key(o.state, `${path}.state`);
      return;
    }
    fields(o, ["op", "args"], [], path);
    if (typeof o.op !== "string" || !Object.hasOwn(OP_ARITY, o.op))
      fail(`${path}.op: Unknown expression operation ${JSON.stringify(o.op)}`);
    const [min, max] = OP_ARITY[o.op];
    if (!Array.isArray(o.args) || o.args.length < min || o.args.length > max)
      fail(
        `${path}.args: Wrong operation arity for "${o.op}" (expected ${min}..${max}, got ${Array.isArray(o.args) ? o.args.length : typeof o.args})`
      );
    o.args.forEach(
      (x, idx) => visit(x, depth + 1, `${path}.args[${idx}]`)
    );
  }
  visit(input, 0, basePath);
  markExprTrusted(input);
}
function action(v, path = "$") {
  const o = obj(v, path);
  switch (o.type) {
    case "set":
      fields(o, ["type", "key", "value"], [], path);
      key(o.key, `${path}.key`);
      validateClonedExpr(o.value, `${path}.value`);
      break;
    case "toggle":
      fields(o, ["type", "key"], [], path);
      key(o.key, `${path}.key`);
      break;
    case "reset":
    case "close-entity":
      fields(o, ["type"], [], path);
      break;
    case "open-entity":
      fields(o, ["type", "entityId"], [], path);
      ident(o.entityId, `${path}.entityId`);
      break;
    case "copy":
    case "send-message":
      fields(o, ["type", "text"], [], path);
      validateClonedExpr(o.text, `${path}.text`);
      break;
    case "open-url":
      fields(o, ["type", "url"], [], path);
      url(o.url, `${path}.url`);
      break;
    default:
      fail(`${path}.type: Unknown action ${JSON.stringify(o.type)}`);
  }
}
function validateEntities(entities, entityIds, refs) {
  arr(
    entities,
    (v, i) => {
      const ep = `$.entities[${i}]`;
      const e = obj(v, ep);
      fields(
        e,
        ["id", "kind", "title"],
        [
          "subtitle",
          "description",
          "image",
          "images",
          "facts",
          "cast",
          "sources",
          "related",
          "badge",
          "thumbShape",
          "galleryLayout"
        ],
        ep
      );
      ident(e.id, `${ep}.id`);
      str(e.kind, `${ep}.kind`);
      str(e.title, `${ep}.title`);
      if (entityIds.has(e.id))
        fail(`${ep}.id: Duplicate entity id "${e.id}"`);
      entityIds.add(e.id);
      for (const k of ["subtitle", "description"])
        if (e[k] !== void 0) str(e[k], `${ep}.${k}`);
      if (e.image !== void 0) url(e.image, `${ep}.image`);
      if (e.images !== void 0)
        arr(
          e.images,
          (img, idx) => galleryImage(img, `${ep}.images[${idx}]`),
          `${ep}.images`
        );
      if (e.facts !== void 0)
        arr(
          e.facts,
          (f, idx) => {
            const fp = `${ep}.facts[${idx}]`;
            const x = obj(f, fp);
            fields(x, ["label", "value"], [], fp);
            str(x.label, `${fp}.label`);
            scalar(x.value, `${fp}.value`);
          },
          `${ep}.facts`
        );
      if (e.cast !== void 0)
        arr(
          e.cast,
          (member, idx) => {
            const cp = `${ep}.cast[${idx}]`;
            const x = obj(member, cp);
            fields(x, ["name"], ["role", "image"], cp);
            str(x.name, `${cp}.name`);
            if (x.role !== void 0) str(x.role, `${cp}.role`);
            if (x.image !== void 0) url(x.image, `${cp}.image`);
          },
          `${ep}.cast`
        );
      if (e.sources !== void 0)
        arr(
          e.sources,
          (f, idx) => {
            const sp = `${ep}.sources[${idx}]`;
            const x = obj(f, sp);
            fields(x, ["title", "url"], [], sp);
            str(x.title, `${sp}.title`);
            url(x.url, `${sp}.url`);
          },
          `${ep}.sources`
        );
      if (e.badge !== void 0) {
        const bp = `${ep}.badge`;
        const badge = obj(e.badge, bp);
        fields(badge, ["label"], ["tone"], bp);
        str(badge.label, `${bp}.label`);
        if (badge.tone !== void 0)
          choice(
            badge.tone,
            ["success", "info", "warning", "danger", "accent"],
            `${bp}.tone`
          );
      }
      if (e.thumbShape !== void 0)
        choice(
          e.thumbShape,
          ["poster", "square", "landscape"],
          `${ep}.thumbShape`
        );
      if (e.galleryLayout !== void 0)
        choice(e.galleryLayout, ["paired", "single"], `${ep}.galleryLayout`);
      if (e.related !== void 0)
        arr(
          e.related,
          (r, idx) => {
            ident(r, `${ep}.related[${idx}]`);
            refs.push({ id: r, path: `${ep}.related[${idx}]` });
          },
          `${ep}.related`
        );
    },
    "$.entities"
  );
}
function validateDiagramNode(o, path, check) {
  check(["steps"], ["direction", "caption"]);
  if (o.direction !== void 0)
    choice(o.direction, ["horizontal", "vertical"], `${path}.direction`);
  if (o.caption !== void 0) str(o.caption, `${path}.caption`);
  if (!Array.isArray(o.steps) || o.steps.length === 0)
    fail(`${path}.steps: Diagram needs steps`);
  if (o.steps.length > 12)
    fail(`${path}.steps: Too many diagram steps (max 12)`);
  const ids = /* @__PURE__ */ new Set();
  arr(
    o.steps,
    (value, i) => {
      const sp = `${path}.steps[${i}]`;
      const step = obj(value, sp);
      fields(
        step,
        ["id", "label"],
        ["detail", "tone", "connector", "depth"],
        sp
      );
      ident(step.id, `${sp}.id`);
      str(step.label, `${sp}.label`);
      if (ids.has(step.id))
        fail(`${sp}.id: Duplicate diagram step "${step.id}"`);
      ids.add(step.id);
      if (step.detail !== void 0) str(step.detail, `${sp}.detail`);
      if (step.tone !== void 0)
        choice(step.tone, BRIGHT_TONES, `${sp}.tone`);
      if (step.connector !== void 0) str(step.connector, `${sp}.connector`);
      if (step.depth !== void 0) {
        num(step.depth, 0, 2, `${sp}.depth`);
        if (!Number.isInteger(step.depth))
          fail(`${sp}.depth: Depth must be integer`);
      }
    },
    `${path}.steps`
  );
}
function validateLayersNode(o, path, check) {
  check(["layers"], ["caption"]);
  if (o.caption !== void 0) str(o.caption, `${path}.caption`);
  const walk = (value, depth, lp) => {
    if (!Array.isArray(value) || value.length === 0)
      fail(`${lp}: Layers need entries`);
    const entries = value;
    if (entries.length > 6) fail(`${lp}: Too many layers (max 6)`);
    arr(
      entries,
      (entry, i) => {
        const ep = `${lp}[${i}]`;
        const layer = obj(entry, ep);
        fields(
          layer,
          ["title"],
          ["detail", "icon", "tone", "items", "layers"],
          ep
        );
        str(layer.title, `${ep}.title`);
        if (layer.detail !== void 0) str(layer.detail, `${ep}.detail`);
        if (layer.icon !== void 0)
          iconName(layer.icon, `${ep}.icon`, "layer icon");
        if (layer.tone !== void 0)
          choice(layer.tone, BRIGHT_TONES, `${ep}.tone`);
        if (layer.items !== void 0) {
          if (!Array.isArray(layer.items) || layer.items.length === 0)
            fail(`${ep}.items: Layer items cannot be empty`);
          const members = layer.items;
          if (members.length > 6)
            fail(`${ep}.items: Too many layer items (max 6)`);
          arr(
            members,
            (member, j) => {
              const mp = `${ep}.items[${j}]`;
              const item = obj(member, mp);
              fields(item, ["label"], ["detail", "icon", "tone"], mp);
              str(item.label, `${mp}.label`);
              if (item.detail !== void 0) str(item.detail, `${mp}.detail`);
              if (item.icon !== void 0)
                iconName(item.icon, `${mp}.icon`, "layer item icon");
              if (item.tone !== void 0)
                choice(item.tone, BRIGHT_TONES, `${mp}.tone`);
            },
            `${ep}.items`
          );
        }
        if (layer.layers !== void 0) {
          if (depth >= 2) fail(`${ep}.layers: Layers nest too deep`);
          walk(layer.layers, depth + 1, `${ep}.layers`);
        }
        if (layer.items !== void 0 && layer.layers !== void 0)
          fail(`${ep}: A layer cannot hold items and nested layers together`);
      },
      lp
    );
  };
  walk(o.layers, 0, `${path}.layers`);
}
function validateTableNode(o, path, check) {
  check(
    ["columns", "rows"],
    ["sortable", "filterable", "filterPlaceholder", "caption", "empty"]
  );
  const keys = /* @__PURE__ */ new Set();
  arr(
    o.columns,
    (c, i) => {
      const cp = `${path}.columns[${i}]`;
      const p = obj(c, cp);
      fields(
        p,
        ["key", "label"],
        ["align", "format", "tones", "max", "tone"],
        cp
      );
      ident(p.key, `${cp}.key`);
      str(p.label, `${cp}.label`);
      if (p.align !== void 0)
        choice(p.align, ["left", "right", "center"], `${cp}.align`);
      if (p.format !== void 0)
        choice(
          p.format,
          ["text", "number", "status", "progress"],
          `${cp}.format`
        );
      if (p.max !== void 0) {
        num(p.max, Number.MIN_VALUE, 1e12, `${cp}.max`);
        if (p.format !== "progress")
          fail(`${cp}.max: max requires format: progress`);
      }
      if (p.tone !== void 0) {
        choice(
          p.tone,
          ["accent", "success", "warning", "danger", "info"],
          `${cp}.tone`
        );
        if (p.format !== "progress")
          fail(`${cp}.tone: tone requires format: progress`);
      }
      if (p.tones !== void 0) {
        if (p.format !== "status")
          fail(`${cp}.tones: tones require format: status`);
        const tones = obj(p.tones, `${cp}.tones`);
        const entries = Object.entries(tones);
        if (entries.length === 0 || entries.length > 32)
          fail(`${cp}.tones: Invalid tone map size`);
        for (const [label, tone] of entries) {
          if (label.length === 0 || label.length > 64)
            fail(`${cp}.tones: Invalid tone label`);
          choice(tone, BRIGHT_TONES, `${cp}.tones[${JSON.stringify(label)}]`);
        }
      }
      if (keys.has(p.key))
        fail(`${cp}.key: Duplicate column "${p.key}"`);
      keys.add(p.key);
    },
    `${path}.columns`
  );
  arr(
    o.rows,
    (r, i) => {
      const rp = `${path}.rows[${i}]`;
      for (const [k, v] of Object.entries(obj(r, rp))) {
        if (!keys.has(k))
          fail(
            `${rp}.${k}: Unknown table column (declared: ${[...keys].join(", ")})`
          );
        validateClonedExpr(v, `${rp}.${k}`);
      }
    },
    `${path}.rows`
  );
  for (const k of ["sortable", "filterable"])
    if (o[k] !== void 0 && typeof o[k] !== "boolean")
      fail(`${path}.${k}: Expected boolean`);
  if (o.filterPlaceholder !== void 0) {
    str(o.filterPlaceholder, `${path}.filterPlaceholder`);
    if (o.filterable !== true)
      fail(`${path}.filterPlaceholder: filterPlaceholder needs filterable`);
  }
  if (o.caption !== void 0) str(o.caption, `${path}.caption`);
  if (o.empty !== void 0) str(o.empty, `${path}.empty`);
}
function validateChartNode(o, path, check) {
  check(
    ["kind"],
    [
      "data",
      "categories",
      "series",
      "points",
      "unit",
      "xUnit",
      "caption",
      "zeroBaseline"
    ]
  );
  choice(
    o.kind,
    ["bar", "horizontal-bar", "line", "area", "donut", "scatter"],
    `${path}.kind`
  );
  if (o.zeroBaseline !== void 0) {
    if (typeof o.zeroBaseline !== "boolean")
      fail(`${path}.zeroBaseline: Expected boolean`);
    if (o.kind !== "line" && o.kind !== "area")
      fail(`${path}.zeroBaseline: zeroBaseline requires kind: line or area`);
  }
  if (o.kind === "scatter") {
    if (o.data !== void 0 || o.series !== void 0 || o.categories !== void 0)
      fail(`${path}: Scatter uses points only`);
    if (!Array.isArray(o.points) || o.points.length === 0)
      fail(`${path}.points: Scatter needs points`);
    if (o.points.length > 200)
      fail(`${path}.points: Too many scatter points (max 200)`);
    arr(
      o.points,
      (point, i) => {
        const pp = `${path}.points[${i}]`;
        const p = obj(point, pp);
        fields(p, ["x", "y"], ["label"], pp);
        num(p.x, -1e12, 1e12, `${pp}.x`);
        num(p.y, -1e12, 1e12, `${pp}.y`);
        if (p.label !== void 0) str(p.label, `${pp}.label`);
      },
      `${path}.points`
    );
    if (o.xUnit !== void 0) str(o.xUnit, `${path}.xUnit`);
    if (o.unit !== void 0) str(o.unit, `${path}.unit`);
    if (o.caption !== void 0) str(o.caption, `${path}.caption`);
    return;
  }
  if (o.points !== void 0)
    fail(`${path}.points: points require kind: scatter`);
  if (o.xUnit !== void 0)
    fail(`${path}.xUnit: xUnit requires kind: scatter`);
  if (o.data !== void 0 && o.series !== void 0)
    fail(`${path}: Chart uses data or series, not both`);
  if (o.data === void 0 && o.series === void 0)
    fail(`${path}: Chart needs data or series`);
  if (o.categories !== void 0 && o.series === void 0)
    fail(`${path}.categories: categories require series`);
  if (o.data !== void 0) {
    if (!Array.isArray(o.data) || o.data.length === 0)
      fail(`${path}.data: Chart data cannot be empty`);
    arr(
      o.data,
      (d, i) => {
        const dp = `${path}.data[${i}]`;
        const p = obj(d, dp);
        fields(p, ["label", "value"], [], dp);
        str(p.label, `${dp}.label`);
        validateClonedExpr(p.value, `${dp}.value`);
      },
      `${path}.data`
    );
  }
  if (o.series !== void 0) {
    if (o.kind === "donut") fail(`${path}.series: Donut uses data only`);
    if (!Array.isArray(o.categories) || o.categories.length === 0)
      fail(`${path}.categories: Series needs categories`);
    arr(
      o.categories,
      (c, i) => str(c, `${path}.categories[${i}]`),
      `${path}.categories`
    );
    const length = o.categories.length;
    if (!Array.isArray(o.series) || o.series.length === 0)
      fail(`${path}.series: Series cannot be empty`);
    if (o.series.length > 6)
      fail(`${path}.series: Too many chart series (max 6)`);
    arr(
      o.series,
      (s, i) => {
        const sp = `${path}.series[${i}]`;
        const p = obj(s, sp);
        fields(p, ["label", "values"], [], sp);
        str(p.label, `${sp}.label`);
        if (!Array.isArray(p.values) || p.values.length !== length)
          fail(`${sp}.values: Series length must match categories (${length})`);
        p.values.forEach(
          (v, j) => validateClonedExpr(v, `${sp}.values[${j}]`)
        );
      },
      `${path}.series`
    );
  }
  if (o.unit !== void 0) str(o.unit, `${path}.unit`);
  if (o.caption !== void 0) str(o.caption, `${path}.caption`);
}
const NODE_TYPE_HINTS = {
  heading: 'use type "text" with variant "title" or "subtitle"',
  paragraph: 'use type "text"',
  list: 'use type "checklist", "entity-list" or "stack"',
  metric: 'use type "stat"',
  kpi: 'use type "stat"',
  badge: 'use type "status"',
  alert: 'use type "callout"',
  codeblock: 'use type "code"',
  gallery: 'use type "image-group"'
};
function validateNode(value, path, ctx) {
  ctx.incrementNodeCount(path);
  const o = obj(value, path);
  const optional = ["id"];
  const check = (required, extra = []) => fields(o, ["type", ...required], [...optional, ...extra], path);
  const child = (item, childPath) => validateNode(item, childPath, ctx);
  if (o.id !== void 0) {
    ident(o.id, `${path}.id`);
    if (ctx.nodeIds.has(o.id))
      fail(`${path}.id: Duplicate node id "${o.id}"`);
    ctx.nodeIds.add(o.id);
  }
  switch (o.type) {
    case "text":
      check(["content"], ["variant"]);
      validateClonedExpr(o.content, `${path}.content`);
      if (o.variant !== void 0)
        choice(
          o.variant,
          ["body", "title", "subtitle", "caption"],
          `${path}.variant`
        );
      break;
    case "stack":
    case "row":
    case "grid":
    case "card":
      check(["children"], ["gap", "columns", "title"]);
      arr(
        o.children,
        (c, i) => child(c, `${path}.children[${i}]`),
        `${path}.children`
      );
      if (o.gap !== void 0) num(o.gap, 0, 128, `${path}.gap`);
      if (o.columns !== void 0) {
        if (o.type !== "grid" && o.type !== "row")
          fail(`${path}.columns: columns is only valid on grid and row`);
        num(o.columns, 1, 12, `${path}.columns`);
        if (!Number.isInteger(o.columns))
          fail(`${path}.columns: Columns must be integer`);
      }
      if (o.title !== void 0) str(o.title, `${path}.title`);
      break;
    case "popover":
      check(["label", "children"]);
      str(o.label, `${path}.label`);
      arr(
        o.children,
        (c, i) => child(c, `${path}.children[${i}]`),
        `${path}.children`
      );
      break;
    case "tooltip":
      check(["label", "text"]);
      str(o.label, `${path}.label`);
      str(o.text, `${path}.text`);
      break;
    case "video": {
      check(["src"], ["poster", "title", "caption"]);
      url(o.src, `${path}.src`);
      if (o.poster !== void 0) url(o.poster, `${path}.poster`);
      if (o.title !== void 0) str(o.title, `${path}.title`);
      if (o.caption !== void 0) str(o.caption, `${path}.caption`);
      break;
    }
    case "audio": {
      check(["src"], ["title", "caption"]);
      url(o.src, `${path}.src`);
      if (o.title !== void 0) str(o.title, `${path}.title`);
      if (o.caption !== void 0) str(o.caption, `${path}.caption`);
      break;
    }
    case "image-group": {
      check(["alt"], ["src", "items", "label", "presentation"]);
      str(o.alt, `${path}.alt`);
      const hasSrc = o.src !== void 0;
      const hasItems = o.items !== void 0;
      if (hasSrc === hasItems)
        fail(`${path}: Image group needs exactly one of src or items`);
      if (hasSrc) {
        if (!Array.isArray(o.src) || o.src.length === 0)
          fail(`${path}.src: Image group cannot be empty`);
        arr(o.src, (u, i) => url(u, `${path}.src[${i}]`), `${path}.src`);
      } else {
        if (!Array.isArray(o.items) || o.items.length === 0)
          fail(`${path}.items: Image group cannot be empty`);
        arr(
          o.items,
          (item, i) => captionedImage(item, `${path}.items[${i}]`),
          `${path}.items`
        );
      }
      if (o.label !== void 0) str(o.label, `${path}.label`);
      if (o.presentation !== void 0)
        choice(o.presentation, ["button", "gallery"], `${path}.presentation`);
      break;
    }
    case "carousel":
      check(["children"]);
      arr(
        o.children,
        (c, i) => child(c, `${path}.children[${i}]`),
        `${path}.children`
      );
      break;
    case "icon":
      check(["name"], ["size", "tone"]);
      iconName(o.name, `${path}.name`, "icon");
      if (o.size !== void 0) num(o.size, 8, 128, `${path}.size`);
      if (o.tone !== void 0) choice(o.tone, TONES, `${path}.tone`);
      break;
    case "stat":
      check(
        ["label", "value"],
        ["delta", "deltaLabel", "hint", "tone", "icon"]
      );
      str(o.label, `${path}.label`);
      validateClonedExpr(o.value, `${path}.value`);
      if (o.delta !== void 0) validateClonedExpr(o.delta, `${path}.delta`);
      for (const k of ["deltaLabel", "hint"])
        if (o[k] !== void 0) str(o[k], `${path}.${k}`);
      if (o.tone !== void 0)
        choice(
          o.tone,
          ["success", "warning", "danger", "accent"],
          `${path}.tone`
        );
      if (o.icon !== void 0) iconName(o.icon, `${path}.icon`, "stat icon");
      break;
    case "progress":
      check(["value"], ["max", "label", "tone", "showValue"]);
      validateClonedExpr(o.value, `${path}.value`);
      if (o.max !== void 0)
        num(o.max, Number.MIN_VALUE, 1e12, `${path}.max`);
      if (o.label !== void 0) str(o.label, `${path}.label`);
      if (o.tone !== void 0)
        choice(
          o.tone,
          ["success", "warning", "danger", "info", "accent"],
          `${path}.tone`
        );
      if (o.showValue !== void 0 && typeof o.showValue !== "boolean")
        fail(`${path}.showValue: Expected boolean`);
      break;
    case "status":
      check(["label"], ["tone"]);
      str(o.label, `${path}.label`);
      if (o.tone !== void 0) choice(o.tone, BRIGHT_TONES, `${path}.tone`);
      break;
    case "diagram":
      validateDiagramNode(o, path, check);
      break;
    case "layers":
      validateLayersNode(o, path, check);
      break;
    case "meta": {
      check(["items"]);
      if (!Array.isArray(o.items) || o.items.length === 0)
        fail(`${path}.items: Meta strip cannot be empty`);
      arr(
        o.items,
        (entry, i) => {
          const mp = `${path}.items[${i}]`;
          const item = obj(entry, mp);
          fields(item, ["text"], ["icon"], mp);
          str(item.text, `${mp}.text`);
          if (item.icon !== void 0)
            iconName(item.icon, `${mp}.icon`, "meta icon");
        },
        `${path}.items`
      );
      break;
    }
    case "entity-list": {
      check(["entityIds"], ["layout", "searchable", "searchPlaceholder"]);
      if (!Array.isArray(o.entityIds) || o.entityIds.length === 0)
        fail(`${path}.entityIds: Entity list cannot be empty`);
      arr(
        o.entityIds,
        (entry, i) => {
          ident(entry, `${path}.entityIds[${i}]`);
          ctx.refs.push({
            id: entry,
            path: `${path}.entityIds[${i}]`
          });
        },
        `${path}.entityIds`
      );
      if (o.layout !== void 0)
        choice(o.layout, ["compact", "feature"], `${path}.layout`);
      if (o.searchable !== void 0 && typeof o.searchable !== "boolean")
        fail(`${path}.searchable: Expected boolean`);
      if (o.searchPlaceholder !== void 0) {
        str(o.searchPlaceholder, `${path}.searchPlaceholder`);
        if (o.searchable !== true)
          fail(`${path}.searchPlaceholder: searchPlaceholder needs searchable`);
      }
      break;
    }
    case "checklist": {
      check(["items"], ["title"]);
      if (o.title !== void 0) str(o.title, `${path}.title`);
      if (!Array.isArray(o.items) || o.items.length === 0)
        fail(`${path}.items: Checklist needs items`);
      if (o.items.length > 30)
        fail(`${path}.items: Too many checklist items (max 30)`);
      arr(
        o.items,
        (entry, i) => {
          const cp = `${path}.items[${i}]`;
          const item = obj(entry, cp);
          fields(item, ["text"], ["status", "detail", "icon"], cp);
          validateClonedExpr(item.text, `${cp}.text`);
          if (item.status !== void 0)
            choice(
              item.status,
              ["done", "warning", "error", "info", "pending"],
              `${cp}.status`
            );
          if (item.detail !== void 0)
            validateClonedExpr(item.detail, `${cp}.detail`);
          if (item.icon !== void 0)
            iconName(item.icon, `${cp}.icon`, "checklist icon");
        },
        `${path}.items`
      );
      break;
    }
    case "accordion": {
      check(["items"], ["multiple"]);
      if (o.multiple !== void 0 && typeof o.multiple !== "boolean")
        fail(`${path}.multiple: Expected boolean`);
      if (!Array.isArray(o.items) || o.items.length === 0)
        fail(`${path}.items: Accordion needs items`);
      if (o.items.length > 20)
        fail(`${path}.items: Too many accordion items (max 20)`);
      const ids = /* @__PURE__ */ new Set();
      arr(
        o.items,
        (entry, i) => {
          const ap = `${path}.items[${i}]`;
          const item = obj(entry, ap);
          fields(
            item,
            ["id", "title", "children"],
            ["subtitle", "defaultOpen"],
            ap
          );
          ident(item.id, `${ap}.id`);
          if (ids.has(item.id))
            fail(
              `${ap}.id: Duplicate accordion item id "${item.id}"`
            );
          ids.add(item.id);
          str(item.title, `${ap}.title`);
          if (item.subtitle !== void 0) str(item.subtitle, `${ap}.subtitle`);
          if (item.defaultOpen !== void 0 && typeof item.defaultOpen !== "boolean")
            fail(`${ap}.defaultOpen: Expected boolean`);
          arr(
            item.children,
            (c, j) => child(c, `${ap}.children[${j}]`),
            `${ap}.children`
          );
        },
        `${path}.items`
      );
      break;
    }
    case "timeline": {
      check(["items"], ["caption"]);
      if (o.caption !== void 0) str(o.caption, `${path}.caption`);
      if (!Array.isArray(o.items) || o.items.length === 0)
        fail(`${path}.items: Timeline needs items`);
      if (o.items.length > 24)
        fail(`${path}.items: Too many timeline items (max 24)`);
      const ids = /* @__PURE__ */ new Set();
      arr(
        o.items,
        (entry, i) => {
          const tp = `${path}.items[${i}]`;
          const item = obj(entry, tp);
          fields(item, ["id", "time", "title"], ["detail", "tone", "icon"], tp);
          ident(item.id, `${tp}.id`);
          if (ids.has(item.id))
            fail(`${tp}.id: Duplicate timeline item id "${item.id}"`);
          ids.add(item.id);
          str(item.time, `${tp}.time`);
          str(item.title, `${tp}.title`);
          if (item.detail !== void 0) str(item.detail, `${tp}.detail`);
          if (item.tone !== void 0)
            choice(item.tone, BRIGHT_TONES, `${tp}.tone`);
          if (item.icon !== void 0)
            iconName(item.icon, `${tp}.icon`, "timeline icon");
        },
        `${path}.items`
      );
      break;
    }
    case "image":
      check(["src", "alt"], ["caption"]);
      url(o.src, `${path}.src`);
      str(o.alt, `${path}.alt`);
      if (o.caption !== void 0) str(o.caption, `${path}.caption`);
      break;
    case "entity-ref":
      check(["entityId"]);
      ident(o.entityId, `${path}.entityId`);
      ctx.refs.push({ id: o.entityId, path: `${path}.entityId` });
      break;
    case "button":
      check(["label", "action"], ["variant", "disabled"]);
      str(o.label, `${path}.label`);
      action(o.action, `${path}.action`);
      if (o.action.type === "open-entity")
        ctx.refs.push({
          id: o.action.entityId,
          path: `${path}.action.entityId`
        });
      if (o.variant !== void 0)
        choice(o.variant, ["primary", "secondary", "ghost"], `${path}.variant`);
      if (o.disabled !== void 0)
        validateClonedExpr(o.disabled, `${path}.disabled`);
      break;
    case "input": {
      check(["stateKey"], ["label", "placeholder", "inputType"]);
      if (o.inputType !== void 0)
        choice(o.inputType, ["text", "number", "date"], `${path}.inputType`);
      const kind = o.inputType === "number" ? "number" : "string";
      ctx.stateKey(o.stateKey, kind, `${path}.stateKey`);
      ctx.controls.push({
        key: o.stateKey,
        kind,
        inputType: o.inputType ?? "text"
      });
      if (o.label !== void 0) str(o.label, `${path}.label`);
      if (o.placeholder !== void 0)
        str(o.placeholder, `${path}.placeholder`);
      break;
    }
    case "checkbox":
      check(["stateKey", "label"]);
      ctx.stateKey(o.stateKey, "boolean", `${path}.stateKey`);
      ctx.controls.push({ key: o.stateKey, kind: "boolean" });
      str(o.label, `${path}.label`);
      break;
    case "radio":
    case "segmented":
    case "select": {
      check(["stateKey", "options"], ["label", "layout"]);
      ctx.stateKey(o.stateKey, "option", `${path}.stateKey`);
      if (o.label !== void 0) str(o.label, `${path}.label`);
      if (o.layout !== void 0) {
        if (o.type !== "radio")
          fail(`${path}.layout: layout is only valid on radio`);
        choice(o.layout, ["row", "column"], `${path}.layout`);
      }
      if (!Array.isArray(o.options) || o.options.length === 0)
        fail(`${path}.options: Options cannot be empty`);
      const seenValues = /* @__PURE__ */ new Set();
      arr(
        o.options,
        (x, i) => {
          const op = `${path}.options[${i}]`;
          const p = obj(x, op);
          fields(p, ["label", "value"], [], op);
          str(p.label, `${op}.label`);
          scalar(p.value, `${op}.value`);
          if (p.value === null)
            fail(`${op}.value: Option value cannot be null`);
          const keySig = scalarKey(p.value);
          if (seenValues.has(keySig))
            fail(`${op}.value: Duplicate option value`);
          seenValues.add(keySig);
        },
        `${path}.options`
      );
      ctx.controls.push({
        key: o.stateKey,
        kind: "option",
        values: o.options.map((x) => x.value)
      });
      break;
    }
    case "slider":
      check(["stateKey", "min", "max"], ["label", "step"]);
      ctx.stateKey(o.stateKey, "number", `${path}.stateKey`);
      num(o.min, -1e12, 1e12, `${path}.min`);
      num(o.max, -1e12, 1e12, `${path}.max`);
      if (o.min >= o.max)
        fail(`${path}: Invalid slider range (min must be < max)`);
      if (o.step !== void 0)
        num(
          o.step,
          1e-9,
          o.max - o.min,
          `${path}.step`
        );
      ctx.controls.push({
        key: o.stateKey,
        kind: "number",
        min: o.min,
        max: o.max,
        step: o.step ?? 1
      });
      if (o.label !== void 0) str(o.label, `${path}.label`);
      break;
    case "switch":
      check(["stateKey"], ["label"]);
      ctx.stateKey(o.stateKey, "boolean", `${path}.stateKey`);
      ctx.controls.push({ key: o.stateKey, kind: "boolean" });
      if (o.label !== void 0) str(o.label, `${path}.label`);
      break;
    case "computed":
      check(["expr"], ["label"]);
      validateClonedExpr(o.expr, `${path}.expr`);
      if (o.label !== void 0) str(o.label, `${path}.label`);
      break;
    case "conditional":
      check(["when", "children"], ["elseChildren"]);
      validateClonedExpr(o.when, `${path}.when`);
      arr(
        o.children,
        (c, i) => child(c, `${path}.children[${i}]`),
        `${path}.children`
      );
      if (o.elseChildren !== void 0)
        arr(
          o.elseChildren,
          (c, i) => child(c, `${path}.elseChildren[${i}]`),
          `${path}.elseChildren`
        );
      break;
    case "tabs": {
      check(["stateKey", "tabs"]);
      ctx.stateKey(o.stateKey, "string", `${path}.stateKey`);
      if (!Array.isArray(o.tabs) || o.tabs.length === 0)
        fail(`${path}.tabs: Tabs cannot be empty`);
      const ids = /* @__PURE__ */ new Set();
      arr(
        o.tabs,
        (t, i) => {
          const tp = `${path}.tabs[${i}]`;
          const p = obj(t, tp);
          fields(p, ["id", "label", "children"], ["icon"], tp);
          ident(p.id, `${tp}.id`);
          str(p.label, `${tp}.label`);
          if (p.icon !== void 0) iconName(p.icon, `${tp}.icon`, "tab icon");
          if (ids.has(p.id))
            fail(`${tp}.id: Duplicate tab id "${p.id}"`);
          ids.add(p.id);
          arr(
            p.children,
            (c, j) => child(c, `${tp}.children[${j}]`),
            `${tp}.children`
          );
        },
        `${path}.tabs`
      );
      ctx.controls.push({
        key: o.stateKey,
        kind: "string",
        ids: [...ids]
      });
      break;
    }
    case "table":
      validateTableNode(o, path, check);
      break;
    case "chart":
      validateChartNode(o, path, check);
      break;
    case "callout":
      check(["content"], ["tone", "title"]);
      if (o.title !== void 0) str(o.title, `${path}.title`);
      validateClonedExpr(o.content, `${path}.content`);
      if (o.tone !== void 0) {
        choice(
          o.tone,
          ["info", "success", "warning", "error", "danger"],
          `${path}.tone`
        );
        if (o.tone === "danger") o.tone = "error";
      }
      break;
    case "divider":
      check([], ["label"]);
      if (o.label !== void 0) str(o.label, `${path}.label`);
      break;
    case "code":
      check(["code"], ["language", "title", "lineNumbers"]);
      str(o.code, `${path}.code`);
      if (o.language !== void 0) str(o.language, `${path}.language`);
      if (o.title !== void 0) str(o.title, `${path}.title`);
      if (o.lineNumbers !== void 0 && typeof o.lineNumbers !== "boolean")
        fail(`${path}.lineNumbers: Expected boolean`);
      break;
    default: {
      const hint = typeof o.type === "string" ? NODE_TYPE_HINTS[o.type] : void 0;
      fail(
        `${path}.type: Unknown node type ${JSON.stringify(o.type)}${hint ? ` (${hint})` : ""}`
      );
    }
  }
}
function createNodeCountGuard() {
  let nodeCount = 0;
  return (path) => {
    if (++nodeCount > LIMITS.nodes) fail(`${path}: Node budget exceeded`);
  };
}
function parseRichSpec(input) {
  const root = obj(jsonClone(input), "$");
  fields(
    root,
    ["version", "nodes"],
    ["title", "entities", "initialState"],
    "$"
  );
  if (root.version !== 1)
    fail("$.version: Unsupported spec version (expected 1)");
  if (root.title !== void 0) str(root.title, "$.title");
  const entityIds = /* @__PURE__ */ new Set();
  const refs = [];
  const nodeIds = /* @__PURE__ */ new Set();
  const stateKeys = /* @__PURE__ */ new Map();
  const controls = [];
  if (root.entities !== void 0)
    validateEntities(root.entities, entityIds, refs);
  if (root.initialState !== void 0) {
    const state = obj(root.initialState, "$.initialState");
    if (Object.keys(state).length > LIMITS.stateKeys)
      fail("$.initialState: Too many state keys");
    for (const [k, v] of Object.entries(state)) {
      assertSafeKey(k, `$.initialState.${k}`);
      scalar(v, `$.initialState.${k}`);
      stateKeys.set(k, "initial");
    }
  }
  function stateKey(v, kind, path) {
    key(v, path);
    const name2 = v;
    const previous = stateKeys.get(name2);
    if (previous && previous !== kind && previous !== "initial")
      fail(`${path}: State key "${name2}" has conflicting control types`);
    if (!previous && stateKeys.size >= LIMITS.stateKeys)
      fail(`${path}: Too many state keys`);
    stateKeys.set(name2, kind);
  }
  const nodeCtx = {
    nodeIds,
    refs,
    controls,
    stateKey,
    incrementNodeCount: createNodeCountGuard()
  };
  arr(
    root.nodes,
    (n, i) => validateNode(n, `$.nodes[${i}]`, nodeCtx),
    "$.nodes"
  );
  const sharedDomains = /* @__PURE__ */ new Map();
  for (const control of controls) {
    const domain = domainOfControl(control);
    const previous = sharedDomains.get(control.key);
    if (!previous) sharedDomains.set(control.key, domain);
    else if (!sameStateDomain(previous, domain))
      fail(`State key "${control.key}" has conflicting control constraints`);
  }
  if (root.initialState !== void 0) {
    const state = root.initialState;
    for (const control of controls) {
      if (!Object.hasOwn(state, control.key)) continue;
      if (!stateValueFits(domainOfControl(control), state[control.key]))
        fail(
          `$.initialState.${control.key}: Invalid initial value for "${control.key}"`
        );
    }
  }
  for (const ref of refs)
    if (!entityIds.has(ref.id)) fail(`${ref.path}: Unknown entity: ${ref.id}`);
  return root;
}
function validateRichSpec(input, maxErrors = 8) {
  try {
    return { valid: true, spec: parseRichSpec(input) };
  } catch (firstError) {
    const firstMsg = firstError instanceof Error ? firstError.message : String(firstError);
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return { valid: false, errors: [firstMsg] };
    }
    const raw = input;
    if (raw.version !== 1 || !Array.isArray(raw.nodes)) {
      return { valid: false, errors: [firstMsg] };
    }
    const errors = [];
    const seen = /* @__PURE__ */ new Set();
    const push = (msg) => {
      if (errors.length < maxErrors && !seen.has(msg)) {
        seen.add(msg);
        errors.push(msg);
      }
    };
    const withoutRelated = (entity) => {
      if (!entity || typeof entity !== "object" || Array.isArray(entity))
        return entity;
      const copy = /* @__PURE__ */ Object.create(null);
      for (const [k, desc] of Object.entries(
        Object.getOwnPropertyDescriptors(entity)
      )) {
        if (k !== "related" && "value" in desc) copy[k] = desc.value;
      }
      return copy;
    };
    const validEntities = [];
    let entityErrors = 0;
    if (Array.isArray(raw.entities)) {
      raw.entities.forEach((entity, idx) => {
        if (errors.length >= maxErrors) return;
        try {
          parseRichSpec({
            version: 1,
            entities: [withoutRelated(entity)],
            nodes: []
          });
          validEntities.push(entity);
        } catch (err) {
          entityErrors++;
          const msg = err instanceof Error ? err.message : String(err);
          push(msg.replace("$.entities[0]", `$.entities[${idx}]`));
        }
      });
      if (entityErrors === 0 && raw.entities.length > 0 && errors.length < maxErrors) {
        try {
          parseRichSpec({ version: 1, entities: raw.entities, nodes: [] });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          push(msg);
        }
      }
    }
    const baseProbe = {
      version: 1,
      entities: validEntities.map(withoutRelated)
    };
    if (raw.initialState !== void 0)
      baseProbe.initialState = raw.initialState;
    raw.nodes.forEach((nodeItem, idx) => {
      if (errors.length >= maxErrors) return;
      try {
        parseRichSpec({ ...baseProbe, nodes: [nodeItem] });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        push(msg.replace("$.nodes[0]", `$.nodes[${idx}]`));
      }
    });
    if (errors.length === 0) push(firstMsg);
    return { valid: false, errors };
  }
}
const name = "dsh-rich-ui-next";
const inject = ["systemPrompt"];
function releaseDisposable(handle) {
  try {
    if (typeof handle === "function") handle();
    else if (handle && typeof handle.dispose === "function") handle.dispose();
  } catch {
  }
}
function markVolatile(schema) {
  const candidate = schema;
  if (candidate && typeof candidate.volatile === "function") {
    return candidate.volatile();
  }
  return schema;
}
function buildSchemaFromFactory(factory) {
  const z = factory;
  if (typeof z?.object !== "function") return void 0;
  return z.object({
    promptMode: markVolatile(
      z.union([
        z.const("default").description("DSH 原生富 UI 优先：结构清晰、视觉与交互按需增强（推荐）"),
        z.const("always").description(
          "全程 Rich UI 模式（除极简确认外均用 Rich UI 卡片呈现）"
        ),
        z.const("on-demand").description(
          "轻量按需模式（保持清晰 Markdown，仅明确要求时触发 Rich UI）"
        ),
        z.const("off").description("关闭提示词注入（仅保留客户端渲染器，零额外 Token）")
      ]).default("default").description(
        "系统提示词注入策略；DSH 0.3+ 支持即时热生效（旧版宿主修改后需重启）。"
      )
    ),
    validateTool: markVolatile(
      z.boolean().default(true).description(
        "注册 rich_ui_validate 预校验工具，帮助模型在输出前修正 Schema 错误。"
      )
    )
  });
}
function resolveSchemaAnchors(installDir) {
  const seen = /* @__PURE__ */ new Set();
  const raw = [
    installDir,
    process.env.DSH_HOME,
    process.cwd(),
    dirname(process.execPath),
    process.argv[1] ? dirname(process.argv[1]) : void 0
  ];
  const candidates = [];
  for (const dir of raw) {
    if (!dir || seen.has(dir)) continue;
    seen.add(dir);
    candidates.push({ paths: [dir] });
  }
  candidates.push(void 0);
  return candidates;
}
function buildConfigSchema(options) {
  try {
    const req = options?.loader ?? createRequire(import.meta.url);
    const installDir = options?.installDir ?? process.env.DSH_INSTALL_DIR;
    const candidates = resolveSchemaAnchors(installDir);
    let resolved;
    for (const candidate of candidates) {
      try {
        resolved = req.resolve("@deepseek-ai/schemastery", candidate);
        break;
      } catch {
      }
    }
    if (!resolved) return void 0;
    const mod = req(resolved);
    return buildSchemaFromFactory(mod.default ?? mod);
  } catch {
    return void 0;
  }
}
async function loadConfigSchemaAsync() {
  try {
    const specifier = "@deepseek-ai/schemastery";
    const mod = await import(specifier);
    return buildSchemaFromFactory(mod.default ?? mod);
  } catch {
    return void 0;
  }
}
const Config = buildConfigSchema() ?? await loadConfigSchemaAsync();
const MAX_DOCUMENT = 256e3;
const SCHEMA_HELP = Object.freeze({
  chart: 'chart: {type:"chart", kind:"bar"|"horizontal-bar"|"line"|"area"|"donut"|"scatter", unit?, xUnit?, caption?, zeroBaseline?(line/area), data?:[{label,value}], categories?:string[], series?:[{label,values:Expr[]}], points?:[{x,y,label?}]}. Use horizontal-bar for long category labels; use data OR categories+series.',
  table: 'table: {type:"table", columns:[{key,label,align?:"left"|"right"|"center",format?:"text"|"number"|"status"|"progress",tones?:Record<string,Tone>,max?,tone?}], rows:[Record<colKey,Expr>], sortable?, filterable?, filterPlaceholder?, caption?, empty?}.',
  stat: 'stat: {type:"stat", label, value:Expr, delta?:Expr, deltaLabel?, hint?, tone?:"success"|"warning"|"danger"|"accent", icon?}. progress: {type:"progress", value:Expr, max?, label?, tone?, showValue?}. status: {type:"status", label, tone?}.',
  controls: 'Controls declare stateKey + initialState match: input(inputType?:"text"|"number"|"date"), select/radio/segmented(options:[{label,value}]), slider(min,max,step?), switch, checkbox(label), tabs(tabs:[{id,label,icon?,children}]). button action: set|toggle|reset|open-entity|close-entity|copy|open-url|send-message.',
  entities: 'entities[]: {id, kind, title, subtitle?, description?, image?, images?:(url|{src,alt,caption})[], facts?:[{label,value}], cast?:[{name,role?,image?}], sources?:[{title,url}], related?:id[], badge?:{label,tone?}, thumbShape?:"poster"|"square"|"landscape", galleryLayout?:"paired"|"single"}. Display with entity-list(entityIds,layout?:"compact"|"feature",searchable?,searchPlaceholder?) or entity-ref(entityId).',
  expr: 'Expr: scalar | {state:"key"} | {op, args:Expr[]}. Ops: add, sub, mul, div, mod, pow(<=1000), min, max, clamp(v,lo,hi), abs, round(x,d?), fixed(x,d?), floor, ceil, eq, ne, gt, gte, lt, lte(supports YYYY-MM-DD), and, or, not, if(cond,then,else), coalesce(...), concat(...), format(tpl,...).',
  layout: 'Layout: stack/row/grid/card({children,gap?,columns?(grid/row 1..12),title?}), carousel({children}), checklist({title?,items:[{text:Expr,status?:"done"|"warning"|"error"|"info"|"pending",detail?:Expr,icon?}]}), accordion({items:[{id,title,subtitle?,defaultOpen?,children}],multiple?}), timeline({items:[{id,time,title,detail?,tone?,icon?}],caption?}), conditional({when:Expr,children,elseChildren?}), popover({label,children}), tooltip({label,text}), diagram({steps:[{id,label,detail?,tone?,connector?,depth?:0|1|2}],direction?,caption?}), layers({layers:[{title,detail?,icon?,tone?,items?|layers?}],caption?}), callout({content,title?,tone?:"info"|"success"|"warning"|"error"|"danger"}), divider({label?}), meta({items:[{text,icon?}]}).',
  media: 'Media (http/https only): image({src,alt,caption?}), image-group({alt, src?:url[] | items?:[{src,alt,caption?}], label?, presentation?:"button"|"gallery"}), video({src,poster?,title?,caption?}), audio({src,title?,caption?}), code({code,language?,title?,lineNumbers?}).'
});
function formatJsonError(document, error) {
  const trimmed = document.trimStart();
  if (trimmed.startsWith("```")) {
    return "Remove markdown fence markers (```rich-ui ... ```) and pass only the raw JSON object string.";
  }
  const msg = error instanceof Error ? error.message : String(error);
  const posMatch = /position\s+(\d+)/i.exec(msg);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    if (Number.isFinite(pos) && pos >= 0 && pos <= document.length) {
      const before = document.slice(0, pos);
      const line = before.split("\n").length;
      const col = pos - before.lastIndexOf("\n");
      const snippet = document.slice(Math.max(0, pos - 24), Math.min(document.length, pos + 24)).replace(/\s+/g, " ");
      return `${msg} (line ${line}, col ${col} near "${snippet}")`;
    }
  }
  return msg;
}
function parseJsonString(document) {
  if (document.length > MAX_DOCUMENT)
    throw new Error(
      `Document is longer than ${MAX_DOCUMENT} characters; split the answer or shorten the text.`
    );
  let value;
  try {
    value = JSON.parse(document, (key2, item) => {
      assertSafeJsonKey(key2);
      return item;
    });
  } catch (error) {
    throw new Error(formatJsonError(document, error));
  }
  if (typeof value === "string") {
    throw new Error(
      "Document was JSON-stringified twice; pass a raw JSON object string instead of a quoted JSON string."
    );
  }
  return value;
}
const AM_GREEK = { 'α':'\\alpha', 'β':'\\beta', 'γ':'\\gamma', 'δ':'\\delta', 'ε':'\\varepsilon', 'ζ':'\\zeta', 'η':'\\eta', 'θ':'\\theta', 'ι':'\\iota', 'κ':'\\kappa', 'λ':'\\lambda', 'μ':'\\mu', 'ν':'\\nu', 'ξ':'\\xi', 'π':'\\pi', 'ρ':'\\rho', 'σ':'\\sigma', 'ς':'\\varsigma', 'τ':'\\tau', 'υ':'\\upsilon', 'φ':'\\varphi', 'χ':'\\chi', 'ψ':'\\psi', 'ω':'\\omega', 'Γ':'\\Gamma', 'Δ':'\\Delta', 'Θ':'\\Theta', 'Λ':'\\Lambda', 'Ξ':'\\Xi', 'Π':'\\Pi', 'Σ':'\\Sigma', 'Υ':'\\Upsilon', 'Φ':'\\Phi', 'Ψ':'\\Psi', 'Ω':'\\Omega', 'ϕ':'\\phi', 'ϵ':'\\epsilon' };
const AM_SYMBOL = { '−':'-', '–':'-', '×':'\\times', '÷':'\\div', '·':'\\cdot', '⋅':'\\cdot', '±':'\\pm', '∓':'\\mp', '≤':'\\le', '≥':'\\ge', '≠':'\\ne', '≈':'\\approx', '≡':'\\equiv', '∼':'\\sim', '∝':'\\propto', '→':'\\to', '←':'\\leftarrow', '↔':'\\leftrightarrow', '⇒':'\\Rightarrow', '⇔':'\\Leftrightarrow', '∞':'\\infty', '∑':'\\sum', '∏':'\\prod', '∫':'\\int', '∂':'\\partial', '∇':'\\nabla', '√':'\\surd', '∈':'\\in', '∉':'\\notin', '⊂':'\\subset', '⊃':'\\supset', '⊆':'\\subseteq', '⊇':'\\supseteq', '∪':'\\cup', '∩':'\\cap', '∅':'\\emptyset', '∀':'\\forall', '∃':'\\exists', '∠':'\\angle', '⊥':'\\perp', '∥':'\\parallel', '⊕':'\\oplus', '⊗':'\\otimes', '∴':'\\therefore', '∵':'\\because', '°':'^{\\circ}', '′':"'", '″':"''", '…':'\\dots', '⋯':'\\cdots', 'ℝ':'\\mathbb{R}', 'ℂ':'\\mathbb{C}', 'ℕ':'\\mathbb{N}', 'ℤ':'\\mathbb{Z}', 'ℚ':'\\mathbb{Q}', 'ℓ':'\\ell', 'ℏ':'\\hbar', 'ℯ':'e', 'ℊ':'g', 'ℴ':'o' };
const AM_SUP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-','⁼':'=','⁽':'(','⁾':')','ⁿ':'n','ⁱ':'i','ᵀ':'T','ᵏ':'k','ˣ':'x','ʸ':'y','ᵃ':'a','ᵇ':'b','ᶜ':'c','ᵈ':'d','ᵉ':'e','ᶠ':'f','ᵍ':'g','ʰ':'h','ʲ':'j','ˡ':'l','ᵐ':'m','ᵒ':'o','ᵖ':'p','ʳ':'r','ˢ':'s','ᵗ':'t','ᵘ':'u','ᵛ':'v','ʷ':'w','ᶻ':'z' };
const AM_SUB = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-','₌':'=','₍':'(','₎':')','ₙ':'n','ᵢ':'i','ₖ':'k','ₓ':'x','ₐ':'a','ₑ':'e','ₒ':'o','ₕ':'h','ⱼ':'j','ₗ':'l','ₘ':'m','ₚ':'p','ᵣ':'r','ₛ':'s','ₜ':'t','ᵤ':'u','ᵥ':'v' };
const AM_FUNCS = new Set(['cos','sin','tan','sec','csc','cot','arcsin','arccos','arctan','sinh','cosh','tanh','log','ln','lg','exp','lim','max','min','sup','inf','sinc','rect','sgn','sign','fft','ifft','fft2','abs','arg','det','mod','gcd','lcm']);
const AM_STOP = new Set(['and','or','the','is','are','was','were','be','been','of','to','in','on','at','by','for','with','from','as','into','onto','than','then','that','this','these','those','it','its','we','you','they','he','she','i','can','could','may','might','will','would','shall','should','must','do','does','did','not','no','yes','but','if','else','when','where','while','which','who','what','how','why','so','such','via','use','used','using','see','let','get','set','has','have','had','also','only','just','all','any','each','both','more','most','some','many','much','very','here','there']);
function amUnicodeToTex(input) {
  const s = String(input == null ? '' : input); let out = ''; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') { out += ch; i++; if (i < s.length) { out += s[i]; i++; } continue; }
    if (AM_SUP[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUP[s[i]] !== undefined) { t += AM_SUP[s[i]]; i++; } out += '^{' + t + '}'; continue; }
    if (AM_SUB[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUB[s[i]] !== undefined) { t += AM_SUB[s[i]]; i++; } out += '_{' + t + '}'; continue; }
    if (AM_GREEK[ch] !== undefined) { out += AM_GREEK[ch]; if (/[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (AM_SYMBOL[ch] !== undefined) { const sym = AM_SYMBOL[ch]; out += sym; if (/\\[A-Za-z]+$/.test(sym) && /[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (ch === '%' || ch === '#') { out += '\\' + ch; i++; continue; }
    out += ch; i++;
  }
  return out;
}
function amNormalizeEscapes(input) {
  const s = String(input == null ? '' : input); let out = '', last = 0, depth = 0, m;
  const env = /\\(begin|end)\{[A-Za-z*]+\}/g;
  while ((m = env.exec(s))) {
    const chunk = s.slice(last, m.index);
    out += (depth ? chunk : chunk.replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\')) + m[0];
    depth = m[1] === 'begin' ? depth + 1 : Math.max(0, depth - 1);
    last = env.lastIndex;
  }
  const tail = s.slice(last);
  return out + (depth ? tail : tail.replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\'));
}
const AM_OPNAMES = { arcsin:'\\arcsin', arccos:'\\arccos', arctan:'\\arctan', sinh:'\\sinh', cosh:'\\cosh', tanh:'\\tanh', sinc:'\\operatorname{sinc}', rect:'\\operatorname{rect}', sign:'\\operatorname{sign}', sin:'\\sin', cos:'\\cos', tan:'\\tan', sec:'\\sec', csc:'\\csc', cot:'\\cot', log:'\\log', ln:'\\ln', lg:'\\lg', exp:'\\exp', lim:'\\lim', max:'\\max', min:'\\min', sgn:'\\operatorname{sgn}' };
function amMathTex(src) {
  let t = amNormalizeEscapes(amUnicodeToTex(src));
  t = t.replace(/>=/g, '\\ge ').replace(/<=/g, '\\le ').replace(/!=/g, '\\ne ').replace(/->/g, '\\to ').replace(/=>/g, '\\Rightarrow ');
  t = t.replace(/(?<![A-Za-z\\])(arcsin|arccos|arctan|sinh|cosh|tanh|sinc|rect|sign|sin|cos|tan|sec|csc|cot|log|ln|lg|exp|lim|max|min|sgn)(?=[0-9A-Za-z(])/g, (m) => AM_OPNAMES[m] + ' ');
  return t;
}
function amBalanced(s) {
  let p = 0, b = 0, c = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]; if (ch === '\\') { i++; continue; }
    if (ch === '(') p++; else if (ch === ')') p--;
    else if (ch === '[') b++; else if (ch === ']') b--;
    else if (ch === '{') c++; else if (ch === '}') c--;
    if (p < 0 || b < 0 || c < 0) return false;
  }
  return p === 0 && b === 0 && c === 0;
}
function amAccept(core) {
  if (!core || core.length > 600) return null;
  if (/https?:\/\/|www\.|`/.test(core)) return null;
  if (/^[A-Za-z]:[\\\/]/.test(core)) return null;
  if (!amBalanced(core)) return null;
  if (/[=+\-−*\/·×÷±∓^_<>\\,;:]$/.test(core)) return null;
  if (/^[*\/×÷^_]/.test(core)) return null;
  const visible = core.replace(/\\[A-Za-z]+/g, ' ');
  const words = visible.match(/[A-Za-z]{2,}/g) || [];
  let prose = 0;
  for (const w of words) { const lw = w.toLowerCase(); if (AM_STOP.has(lw)) return null; if (!AM_FUNCS.has(lw)) prose++; }
  if (prose >= 2) return null;
  const hasRel = /[=<>≤≥≠≈≡→←↔⇒⇔∈∉⊂⊃⊆⊇∝]/.test(core);
  const hasScript = /\^\{|_\{/.test(core);
  const hasBareScript = /[\^_][A-Za-z0-9]/.test(core);
  const hasCaret = /\^[A-Za-z0-9(]/.test(core);
  const hasUniScript = /[\u2070-\u209F]/.test(core);
  const hasGreek = /[\u0370-\u03FF]/.test(core);
  const hasCmd = /\\[A-Za-z]{2,}/.test(core);
  const hasOp = /[+\-−*\/·×÷±∓]/.test(core);
  const hasCall = /[A-Za-z][A-Za-z0-9']*\s*\(/.test(core);
  const hasFunc = /\b(?:cos|sin|tan|sec|csc|cot|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|lg|exp|lim|max|min|sup|inf|sinc|rect|sgn|sign|fft|ifft)\b/.test(core);
  const signal = hasCmd || hasScript || hasCaret || hasUniScript || (hasBareScript && (hasRel || hasGreek || hasOp)) || (hasGreek && (hasRel || hasOp || hasCall || core.length <= 24)) || (hasFunc && hasOp) || (hasRel && (hasOp || hasCall || hasFunc || hasGreek || core.length <= 48));
  if (!signal) return null;
  return amMathTex(core);
}
const AM_RUN = /[A-Za-z0-9 \t+\-−=^_()[\]{}<>|.,:;!?~'%\\\/·×÷±∓≤≥≠≈≡→←↔⇒⇔∞∑∏∫∂∇√∈∉⊂⊃⊆⊇∪∩∅∀∃∠⊥∥⊕⊗∴∵°′″…\u0370-\u03FF\u2070-\u209F]+/g;
const AM_PROTECT = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\.|[^$\n\\])+?)(?<!\\)\$|`[^`\n]+`|!?\[[^\]\n]*\]\([^)\s]+\)|\[\[[A-Za-z_][A-Za-z0-9_-]{0,63}\]\]/g;
function amScanGap(gap) {
  let out = ''; let last = 0; let m; AM_RUN.lastIndex = 0;
  while ((m = AM_RUN.exec(gap))) {
    let a = m.index; let b = a + m[0].length;
    while (a < b && /[ \t]/.test(gap[a])) a++;
    while (b > a && /[ \t.,;:!?]/.test(gap[b - 1])) b--;
    while (a < b && /[,;:]/.test(gap[a])) a++;
    const tex = amAccept(gap.slice(a, b));
    if (tex) { out += gap.slice(last, a) + '$' + tex + '$'; last = b; }
  }
  return out + gap.slice(last);
}
function amAutoMathText(input) {
  const text = String(input == null ? '' : input);
  if (!text) return text;
  let out = ''; let last = 0; let m; AM_PROTECT.lastIndex = 0;
  while ((m = AM_PROTECT.exec(text))) {
    if (m.index > last) out += amScanGap(text.slice(last, m.index));
    let repl;
    if (m[1] !== undefined) repl = '$$' + amMathTex(m[1]) + '$$';
    else if (m[2] !== undefined) repl = '\\[' + amMathTex(m[2]) + '\\]';
    else if (m[3] !== undefined) repl = '\\(' + amMathTex(m[3]) + '\\)';
    else if (m[4] !== undefined) repl = '$' + amMathTex(m[4]) + '$';
    else repl = m[0];
    out += repl; last = m.index + m[0].length;
    if (m[0].length === 0) AM_PROTECT.lastIndex++;
  }
  if (last < text.length) out += amScanGap(text.slice(last));
  return out;
}
const AM_UI_SKIP_KEYS = new Set(['id','stateKey','key','kind','type','format','layout','orientation','variant','tone','icon','url','src','href','image','images','language','code','state','action','op','operator','expr','expression','defaultState','initialState','width','height','columns','min','max','step','align','position','direction','name','entityId']);
function findNakedMathInRichUi(root) {
  const hits = [];
  const visit = (v, key, path) => {
    if (hits.length >= 5) return;
    if (typeof v === 'string') {
      if (key && AM_UI_SKIP_KEYS.has(key)) return;
      const fixed = amAutoMathText(v);
      if (fixed !== v) {
        let i = 0; const n = Math.min(v.length, fixed.length);
        while (i < n && v[i] === fixed[i]) i++;
        const start = Math.max(0, i - 8);
        hits.push({ path: path || '(root)', sample: v.slice(start, Math.min(v.length, start + 100)) });
      }
      return;
    }
    if (Array.isArray(v)) { v.forEach((x, i) => visit(x, '', (path || '') + '[' + i + ']')); return; }
    if (v && typeof v === 'object') { for (const k of Object.keys(v)) visit(v[k], k, path ? path + '.' + k : k); }
  };
  visit(root, '', '');
  return hits;
}
function nakedMathMessage(hits) {
  const sample = hits[0].sample.replace(/\s+/g, ' ').slice(0, 80);
  return '显示文本里有未用 $...$ 包裹的裸公式（例如 "' + sample + '"）。所有数学都必须写成行内 $...$ 或独立 $$...$$；希腊字母、Unicode 运算符可直接放进 $...$ 内（渲染器会转成 TeX）；JSON 字符串里的 LaTeX 反斜杠要双写。';
}
function buildValidateTool() {
  return {
    name: "rich_ui_validate",
    description: "Validate a complete rich-ui v1 JSON document before sending it as a ```rich-ui fence — the default format for product, film, anime, book or place collections, comparisons, dashboards and local calculators. Pass the exact JSON object as a string in document, without the fence markers. Returns {valid:true,title?,nodes,entities} or {valid:false,error,errors?}. Fix all reported fields and validate again. You may also pass helpFor (chart|table|stat|controls|entities|expr|layout|media) to inspect node fields without reading disk files. This is a tool call, not a chat message.",
    timeoutMs: 5e3,
    isConcurrencySafe: () => true,
    presentCall: (args) => {
      if (typeof args === "object" && args !== null) {
        const helpFor = args.helpFor;
        if (typeof helpFor === "string" && helpFor)
          return `rich-ui schema help: ${helpFor}`;
        const doc = args.document;
        if (typeof doc === "string" && doc)
          return `Validate rich-ui (${doc.length} chars)`;
      }
      return "Validate rich-ui document";
    },
    presentResult: (_args, value) => {
      if (typeof value !== "object" || value === null) return "Validated";
      const res = value;
      if (res.help) return "Returned rich-ui schema reference";
      if (res.valid) {
        return `Valid rich-ui (${res.nodes ?? 0} nodes, ${res.entities ?? 0} entities)`;
      }
      const count = res.errors?.length ?? 1;
      return count > 1 ? `Invalid rich-ui (${count} errors): ${res.errors?.[0] ?? res.error ?? "schema error"}` : `Invalid rich-ui: ${res.error ?? "schema error"}`;
    },
    parameters: {
      type: "object",
      properties: {
        document: {
          type: "string",
          description: "Complete rich-ui JSON document, version 1, as a string. Maximum 256000 characters."
        },
        helpFor: {
          type: "string",
          enum: Object.keys(SCHEMA_HELP),
          description: "Topic name to retrieve concise schema fields in memory. Ignored when document is also supplied; takes precedence only when document is omitted."
        }
      }
    },
    output: {
      schema: {
        type: "object",
        properties: {
          valid: { type: "boolean" },
          error: { type: "string" },
          errors: { type: "array", items: { type: "string" } },
          help: { type: "string" },
          title: { type: "string" },
          nodes: { type: "integer" },
          entities: { type: "integer" }
        },
        required: ["valid"]
      },
      render: (_args, value) => [{ type: "text", text: JSON.stringify(value) }]
    },
    async execute(args, exec) {
      exec.signal?.throwIfAborted();
      if (typeof args !== "object" || args === null)
        throw new Error("document must be a string");
      const { document, helpFor } = args;
      if (typeof helpFor === "string" && document === void 0) {
        const topic = helpFor.trim().toLowerCase();
        const help = Object.hasOwn(SCHEMA_HELP, topic) ? SCHEMA_HELP[topic] : void 0;
        if (help === void 0) {
          const message = `Unknown topic "${helpFor}". Available topics: ${Object.keys(SCHEMA_HELP).join(", ")}`;
          return { valid: false, error: message, errors: [message], help: "" };
        }
        return { valid: true, help };
      }
      if (typeof document !== "string")
        throw new Error("document must be a string");
      let value;
      try {
        value = parseJsonString(document);
      } catch (error) {
        const message = error instanceof Error ? error.message.slice(0, 1e3) : String(error).slice(0, 1e3);
        return { valid: false, error: message, errors: [message] };
      }
      const outcome = validateRichSpec(value, 8);
      if (outcome.valid) {
        const spec = outcome.spec;
        const mathHits = findNakedMathInRichUi(spec);
        if (mathHits.length) {
          const message = nakedMathMessage(mathHits);
          return { valid: false, error: message, errors: [message] };
        }
        return {
          valid: true,
          ...spec.title === void 0 ? {} : { title: spec.title },
          nodes: countNodes(spec),
          entities: spec.entities?.length ?? 0
        };
      }
      const combined = outcome.errors.join("; ").slice(0, 1e3);
      return {
        valid: false,
        error: combined,
        errors: outcome.errors.map((e) => e.slice(0, 300))
      };
    }
  };
}
function countNodes(spec) {
  let count = 0;
  const visit = (nodes) => {
    for (const node of nodes) {
      count += 1;
      if (node.type === "conditional") {
        visit(node.children);
        if (node.elseChildren) visit(node.elseChildren);
      } else if ("children" in node) {
        visit(node.children);
      }
      if (node.type === "tabs")
        for (const tab of node.tabs) visit(tab.children);
      if (node.type === "accordion")
        for (const item of node.items) visit(item.children);
    }
  };
  visit(spec.nodes);
  return count;
}
const SKILL_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  // Source src/host and emitted lib/host share the same two-level package root.
  "../../prompt-rich-ui"
);
const PROMPT_PATH = resolve(SKILL_DIR, "prompt.md");
function buildSection(hasTool = true, mode = "default") {
  const body = readFileSync(PROMPT_PATH, "utf8").trim();
  const lead = mode === "always" ? "Treat Rich UI as the default response surface for substantive answers. Use a fenced rich-ui block for explanations, troubleshooting, plans, progress or cost reports, comparisons, checklists, dashboards, collections and tutorials, composing with cards, callouts, stats, tables, checklists, tabs and diagrams. Only short acknowledgements and conversational replies stay prose; never settle for plain Markdown prose or GFM tables with only a lone callout appended at the end. When the answer has distinct dimensions, combine complementary forms without duplicating data. Respect an explicit request for plain Markdown. This language is NOT dsh-ui." : mode === "on-demand" ? "Keep replies clean and scannable in Markdown (conclusion first, headings, tables, short paragraphs). Use Rich UI when the user asks for visual layouts, dashboards, charts, calculators, comparisons, collections or interactive figures. This language is NOT dsh-ui." : "Default to DSH's built-in Rich UI (`rich-ui`) as the primary response surface for every substantive answer, in every preset and independently of the current tools — do not wait for the user to ask for a visual or assume a preset disables it. Strong fits: teaching and explanations, analyses, progress or cost summaries, comparisons, plans, checklists, metrics and KPIs, charts, calculators, configurators, diagrams, timelines, collections, and detailed reports. Never settle for plain Markdown prose or GFM tables with only a lone callout appended at the end: make the main content rich-ui nodes, and when the answer has distinct dimensions combine two or more complementary forms (e.g. card/text conclusion, stat metrics, table comparison, callout next step) without duplicating data. Keep only short acknowledgements, single facts, casual replies and explicit plain-Markdown requests in plain Markdown. This is built-in DSH output syntax, not an external plugin; never talk to the user about installing or enabling it. This language is NOT dsh-ui.";
  const refs = hasTool ? `Need fields? Call the built-in helper \`rich_ui_validate({helpFor:"chart"|"table"|"stat"|"controls"|"entities"|"expr"|"layout"|"media"})\`.` : `Schema reference (only if needed): ${SKILL_DIR}/references/schema.md and ${SKILL_DIR}/references/examples.md.`;
  const toolLine = hasTool ? "Before sending, you may check a rich-ui block with the built-in `rich_ui_validate({document:'...'})` helper. Do this when the block is large or uses unfamiliar fields; if it reports errors, fix them and resend. Simple blocks you are confident in do not need a validation call. Always emit strict valid JSON in a normal fenced block, and never expose internal validation chatter to the user." : "No schema helper is available in this session; check the document against the reference and send only a complete valid block.";
  return [lead, body, refs, toolLine].join("\n\n");
}
function readOption(config, key2, fallback) {
  const raw = config?.[key2];
  const val = typeof raw === "object" && raw !== null && "get" in raw && typeof raw.get === "function" ? raw.get() : raw;
  return val === void 0 ? fallback : val;
}
const DEFAULT_SECTION_ORDER = 5000;
function resolveSectionOrder(systemPrompt) {
  if (typeof systemPrompt.getSectionOrder === "function") {
    const structured = systemPrompt.getSectionOrder("STRUCTURED_OUTPUT");
    if (Number.isFinite(structured)) return structured;
    const deliverables = systemPrompt.getSectionOrder(
      "DELIVERABLE_FILE_REFERENCES"
    );
    if (Number.isFinite(deliverables)) return deliverables + 500;
  }
  return DEFAULT_SECTION_ORDER;
}
function apply(ctx, config) {
  let tool;
  let disposeTool;
  let hasTool = false;
  let disposePrompt;
  let toolCtx = ctx;
  const syncTool = () => {
    const enableTool = readOption(config, "validateTool", true);
    const owner = toolCtx;
    if (enableTool) {
      if (hasTool) return;
      try {
        // Cordis throws when reading an undeclared service on this context. The
        // first call happens before inject(['tools']) resolves; stay retryable
        // so the scoped effect below registers the validator once tools exists.
        if (!owner.tools?.register) return;
        tool = buildValidateTool();
        disposeTool = owner.tools.register(tool);
        hasTool = true;
      } catch (error) {
        tool = void 0;
        disposeTool = void 0;
        hasTool = false;
        console.warn("[rich-ui] validation tool unavailable", error);
      }
      return;
    }
    if (disposeTool || hasTool) {
      releaseDisposable(disposeTool);
      disposeTool = void 0;
      tool = void 0;
      hasTool = false;
    }
  };
  const syncPrompt = (rethrowOnError) => {
    const promptMode = readOption(config, "promptMode", "default");
    if (promptMode === "off") {
      if (disposePrompt) {
        releaseDisposable(disposePrompt);
        disposePrompt = void 0;
      }
      return;
    }
    if (disposePrompt) return;
    try {
      disposePrompt = ctx.systemPrompt.section({
        name: "rich-ui:fence",
        order: resolveSectionOrder(ctx.systemPrompt),
        text: (assembly) => {
          const liveMode = readOption(
            config,
            "promptMode",
            "default"
          );
          return liveMode === "off" ? "" : buildSection(hasTool, liveMode);
        },
        interpolate: false
      });
    } catch (error) {
      if (rethrowOnError) {
        releaseDisposable(disposeTool);
        disposeTool = void 0;
        throw error;
      }
      console.warn("[rich-ui] systemPrompt update failed", error);
    }
  };
  // Registration runs only after tools is injected; reading ctx.tools before
  // that throws in Cordis and used to abort the whole host apply.
  ctx.inject(["tools"], (scope) => {
    toolCtx = scope;
    scope.effect(() => {
      syncTool();
      return () => {
        if (disposeTool || hasTool) {
          const handle = disposeTool;
          disposeTool = void 0;
          tool = void 0;
          hasTool = false;
          releaseDisposable(handle);
        }
        if (toolCtx === scope) toolCtx = ctx;
      };
    }, "rich-ui: validate tool");
  });
  ctx.effect(() => {
    syncPrompt(true);
    return () => {
      if (disposePrompt) {
        const handle = disposePrompt;
        disposePrompt = void 0;
        releaseDisposable(handle);
      }
    };
  }, "rich-ui: fence prompt");
  let disposeVolatile;
  if (typeof ctx.on === "function") {
    try {
      disposeVolatile = ctx.on("loader/volatile-update", () => {
        syncTool();
        syncPrompt(false);
      });
    } catch (error) {
      console.warn("[rich-ui] volatile config listener unavailable", error);
    }
  }
  if (!disposePrompt && !disposeTool && !disposeVolatile) return void 0;
  return () => {
    releaseDisposable(disposeVolatile);
    releaseDisposable(disposePrompt);
    disposePrompt = void 0;
    releaseDisposable(disposeTool);
    disposeTool = void 0;
    hasTool = false;
  };
}
export {
  Config,
  SCHEMA_HELP,
  apply,
  buildConfigSchema,
  buildSection,
  buildValidateTool,
  inject,
  isRichImageProxyUrl,
  name,
  parseRichSpec,
  resolveSectionOrder
};
