import { kh as createLucideIcon, kl as create, km as useProjectStore, kn as isSessionUnlocked, ko as getSecret, kg as jsxRuntimeExports, kp as ToolcraftSelectControl, ki as reactExports, kq as ToolcraftButton, kr as ChevronRight, ks as X, kt as Check, ku as LoaderCircle, kv as ToolcraftTextAreaControl, kw as ToolcraftIconButton, kx as Square, ky as TriangleAlert, kj as ToolcraftText, kz as Trash2 } from './index-DXMqAQce.js';
import { a7 as isDestructive, a8 as isExpensive, a9 as getTool, aa as executeTool, ab as serializeEditorState, ac as toCapabilityDoc, ad as getLiveEditorHost, ae as toAnthropicTools, af as toOpenAITools, ag as runExclusive } from './host-singleton-1kVqNpkQ.js';
import { m as modelsFor, d as defaultModelFor, a as makeBYOKClient } from './models-DtwQHF-8.js';
import { u as useSettingsStore, S as Send, U as Undo2, a as Sparkles } from './Icon-DVVdjQU3.js';
import { U as User } from './InspectorPanel-Cn_VNogs.js';
import { S as ShieldCheck } from './ErrorBoundary-D6mHIV-g.js';
import './ShaderPreviewBrowser-it_lr6XO.js';
import './particle-presets-BTTfrv3S.js';
import './compression-C5lL3E1R.js';

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$3 = [
  ["path", { d: "M4.929 4.929 19.07 19.071", key: "196cmz" }],
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }]
];
const Ban = createLucideIcon("ban", __iconNode$3);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$2 = [
  ["path", { d: "M12 8V4H8", key: "hb8ula" }],
  ["rect", { width: "16", height: "12", x: "4", y: "8", rx: "2", key: "enze0r" }],
  ["path", { d: "M2 14h2", key: "vft8re" }],
  ["path", { d: "M20 14h2", key: "4cs60a" }],
  ["path", { d: "M15 13v2", key: "1xurst" }],
  ["path", { d: "M9 13v2", key: "rq6x2g" }]
];
const Bot = createLucideIcon("bot", __iconNode$2);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$1 = [
  [
    "path",
    {
      d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2",
      key: "18mbvz"
    }
  ],
  ["path", { d: "M6.453 15h11.094", key: "3shlmq" }],
  ["path", { d: "M8.5 2h7", key: "csnxdl" }]
];
const FlaskConical = createLucideIcon("flask-conical", __iconNode$1);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode = [
  [
    "path",
    {
      d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z",
      key: "1ngwbx"
    }
  ]
];
const Wrench = createLucideIcon("wrench", __iconNode);

const isReadOnly = (name) => getTool(name)?.readOnly ?? false;
const DATA_URL_PREFIX = /^data:([^;,]+)?(?:;[^,]*)?,/;
function stripDataUrlPrefix(dataUrl) {
  const match = DATA_URL_PREFIX.exec(dataUrl);
  if (match) {
    return {
      base64: dataUrl.slice(match[0].length),
      mimeType: match[1] || "image/png"
    };
  }
  return { base64: dataUrl, mimeType: "image/png" };
}
function buildToolResultContent(result) {
  const text = JSON.stringify({
    ok: result.ok,
    summary: result.summary,
    data: result.data,
    error: result.error
  });
  if (!result.image) return text;
  const { base64, mimeType } = stripDataUrlPrefix(result.image.dataUrl);
  return [
    { type: "text", text },
    {
      type: "image",
      source: {
        type: "base64",
        media_type: result.image.mimeType ?? mimeType,
        data: base64
      }
    }
  ];
}
async function runTurn(input) {
  const {
    host,
    llm,
    tools,
    system,
    confirmGate,
    onEvent,
    dryRun = false,
    turnLabel = "AI edit"
  } = input;
  const maxSteps = input.limits?.maxSteps ?? 12;
  const maxToolCalls = input.limits?.maxToolCalls ?? 64;
  const maxTokens = input.limits?.maxTokens;
  const emit = (event) => onEvent?.(event);
  const messages = [...input.messages];
  let toolCalls = 0;
  let approveAll = false;
  let lastText = "";
  const usage = {
    inputTokens: 0,
    outputTokens: 0
  };
  const txn = host.beginTransaction(turnLabel);
  try {
    for (let step = 0; step < maxSteps; step++) {
      if (maxTokens !== void 0 && usage.inputTokens + usage.outputTokens >= maxTokens) {
        host.commitTransaction(txn, turnLabel);
        return {
          text: lastText,
          messages,
          toolCalls,
          stoppedReason: "budget",
          committed: true,
          usage
        };
      }
      const response = await llm.complete({ system, messages, tools });
      lastText = response.text;
      if (response.usage) {
        usage.inputTokens += response.usage.inputTokens;
        usage.outputTokens += response.usage.outputTokens;
      }
      if (response.text) emit({ type: "text_delta", text: response.text });
      if (response.toolUses.length === 0) {
        messages.push({ role: "assistant", content: response.text, toolUses: [] });
        host.commitTransaction(txn, turnLabel);
        emit({ type: "turn_complete", text: response.text });
        return {
          text: response.text,
          messages,
          toolCalls,
          stoppedReason: "end_turn",
          committed: true,
          usage
        };
      }
      messages.push({
        role: "assistant",
        content: response.text,
        toolUses: response.toolUses
      });
      const results = [];
      let hitToolCallLimit = false;
      for (let ti = 0; ti < response.toolUses.length; ti++) {
        const toolUse = response.toolUses[ti];
        if (toolCalls >= maxToolCalls) {
          for (let ri = ti; ri < response.toolUses.length; ri++) {
            const pending = response.toolUses[ri];
            const capped = {
              ok: false,
              summary: "Tool-call budget reached",
              error: {
                code: "MAX_TOOL_CALLS",
                message: "Per-turn tool-call limit reached"
              }
            };
            emit({
              type: "tool_result",
              call: { id: pending.id, name: pending.name, args: pending.input },
              result: capped
            });
            results.push({
              toolUseId: pending.id,
              content: JSON.stringify(capped),
              isError: true
            });
          }
          hitToolCallLimit = true;
          break;
        }
        toolCalls++;
        const call = {
          id: toolUse.id,
          name: toolUse.name,
          args: toolUse.input
        };
        emit({ type: "tool_call", call });
        const needsConfirm = !dryRun && !approveAll && (isDestructive(call.name) || isExpensive(call.name));
        if (needsConfirm && confirmGate) {
          emit({ type: "awaiting_confirmation", call });
          const decision = await confirmGate(call);
          if (decision === "approve_for_turn") approveAll = true;
          if (decision === "reject") {
            const rejected = {
              ok: false,
              summary: "Rejected by user",
              error: { code: "REJECTED", message: "User rejected this action" }
            };
            emit({ type: "tool_result", call, result: rejected });
            results.push({
              toolUseId: call.id,
              content: JSON.stringify(rejected),
              isError: true
            });
            continue;
          }
        }
        let result;
        if (dryRun && !isReadOnly(call.name)) {
          result = {
            ok: true,
            summary: `[dry-run] would call ${call.name}`
          };
        } else {
          result = await executeTool(call.name, call.args, host);
        }
        emit({ type: "tool_result", call, result });
        results.push({
          toolUseId: call.id,
          content: buildToolResultContent(result),
          isError: !result.ok
        });
      }
      messages.push({ role: "tool", results });
      if (hitToolCallLimit) {
        host.commitTransaction(txn, turnLabel);
        return {
          text: lastText,
          messages,
          toolCalls,
          stoppedReason: "max_tool_calls",
          committed: true,
          usage
        };
      }
    }
    host.commitTransaction(txn, turnLabel);
    return {
      text: lastText,
      messages,
      toolCalls,
      stoppedReason: "max_steps",
      committed: true,
      usage
    };
  } catch (error) {
    await host.rollbackTransaction(txn);
    const message = error instanceof Error ? error.message : "Agent turn failed";
    emit({ type: "error", error: { code: "LOOP_ERROR", message } });
    return {
      text: lastText,
      messages,
      toolCalls,
      stoppedReason: "error",
      committed: false,
      usage
    };
  }
}

function buildSystemPrompt(host) {
  let state = "(no project open)";
  try {
    state = JSON.stringify(serializeEditorState(host.getProject()));
  } catch {
  }
  return [
    "You are Seenly Editor's video-editing agent. You edit the user's open project by calling tools.",
    "",
    "Guidelines:",
    "- All times are in seconds (float).",
    "- Refer to clips by `clipId` (from list_clips/get_clip). You may also pass `clipIndex` or `atSec` and the tool will resolve the clip.",
    "- Read before you write: use get_editor_state, list_clips, get_clip, and get_capabilities to ground your edits in valid ids and enum values.",
    "- Prefer the specific tool for a task; use execute_action only for capabilities without a dedicated tool.",
    "- Use duplicate_track for timeline-backed video/image/audio tracks. For repeated Motion styling, use transfer_motion_effect_stack or transfer_motion_mask_stack so animated parameters, expressions, ordering, and independent ids are preserved across target layers.",
    "- Destructive/expensive tools (delete, remove, export, AI jobs) require user confirmation — explain what you're about to do.",
    "- After making the requested edits, stop and summarize what you changed.",
    "",
    "Motion Creator (After Effects-style motion graphics):",
    "- The motion model is compositions -> layers -> keyframes. A composition has its own size/duration/frameRate, a stack of layers, plus variables, markers, an optional camera, and lights.",
    "- Layer types: text, shape, image, group, null, composition (precomp), adjustment, particle, scene3d. Add them with add_motion_layer (image needs an assetId or image mediaId; composition needs refCompositionId).",
    "- Typical workflow: create_motion_composition (or apply_motion_template / generate_ad_scene / create_creation_3d_scene / create_product_cinematic_scene / sync_creation_scene_to_motion for persisted semantic scenes that need a render layer) -> add_motion_layer -> animate_layer (two-keyframe tween or a full keyframes array) -> layer up effects (add_motion_effect), masks (add_motion_mask), track mattes, blend modes, parenting, shape modifiers, text animators, expressions, camera, and lights. The finished composition lives in Motion Creator (open it via the motion route; it also appears under the editor's Assets -> Motion gallery). Do NOT auto-place it on the main video-editor timeline: only call insert_motion_into_editor when the user explicitly asks to add the motion to their video / main timeline, or when they ask to export a video file (export_video renders the editor timeline, so insert first ONLY in that case).",
    "- For arbitrary 3D worlds, prop layouts, environment stages, UI in 3D, or agent-built scenes that must remain editable, start with create_creation_3d_scene. It creates semantic creation assets/objects/materials plus a bound native scene3d render layer, then returns objectIdsByKey and renderObjectIdsByKey for follow-up edits. Leave insertIntoEditor off by default so the scene stays in Motion Creator; set insertIntoEditor=true ONLY when the user explicitly wants it placed on the main video-editor timeline. Use add_creation_product_part for semantic product internals/details such as shell/screen/lens/camera-module/board/battery/chip/thermal/screw/connector/gasket/decorative parts, add_creation_screen_stack for layered device displays with editable cover glass/OLED/digitizer/backplate layers, add_creation_camera_module for camera islands with editable lens rings/glass/sensors/flash, add_creation_product_internals for logic-board/battery/chip/connector/screw/thermal layouts, apply_creation_material_preset for credible product/terrain/fabric materials, apply_creation_surface_detail for scratches/dust/fingerprints/smudges/edge wear, apply_creation_bevel for editable chamfers/rounded hard-surface edges, apply_creation_displacement for moon terrain/craters/ridges/product grooves/fabric wrinkles, apply_creation_xray_material for transparent shells/cutaway-style internal reveals, add_creation_cutaway_plane for editable section/cut-plane markers, add_creation_decal for logos/markings/surface labels, add_creation_ui_panel for visible device screens/spatial dashboards/holographic panels with editable text3d rows, add_creation_light_sweep for animated product highlight/glint passes, scatter_creation_objects for repeated rocks/screws/windows/debris/environment dressing, animate_creation_exploded_view for product or object break-aparts, animate_creation_camera for orbit/dolly/zoom camera moves, apply_creation_cloth_wave for simple flag/fabric/ribbon motion, then render_creation_preview to visually inspect the bound semantic scene without manually resolving Motion composition ids. If a persisted creation scene is missing its Motion composition/layer, or the render binding is stale after loading/importing, call sync_creation_scene_to_motion to rebuild or refresh the native scene3d layer and optionally insert it into the editor timeline. Use set_creation_scene_environment for cinematic lighting/environment/room changes, add_creation_scene_object to append new editable objects to that scene later, set_creation_object_geometry to change an object's primitive/model/text3d content after creation, and remove_creation_scene_object to delete semantic objects cleanly.",
    "- For product launches, exploded device reveals, internals, macro camera moves, or premium product intros, start with create_product_cinematic_scene. It creates a native scene3d product assembly plus editable callout text layers and returns both Motion Creator ids and semantic creation-scene metadata for further edits. Leave insertIntoEditor off by default; set insertIntoEditor=true ONLY when the user explicitly wants the product cinematic placed on the main video-editor timeline. Use inspect_creation_product_parts to recover part ids, material ids, render object ids, and existing part features before detailed follow-up edits. Use add_creation_screen_stack for layered product displays, add_creation_camera_module for camera islands/lenses/sensors/flash, add_creation_product_internals for editable internal boards/batteries/chips/connectors/screws/thermal layers, add_creation_light_sweep for animated hero glints/highlight passes, animate_creation_exploded_view to adjust or create editable exploded-view part motion after generation, use apply_creation_xray_material to ghost exterior shells and reveal internals, use add_creation_cutaway_plane to place semantic cut/section planes for future native clipping and current visual previews, use add_creation_decal for brand marks or surface graphics, and use add_creation_product_callout for additional product/internal labels so the callout text layer is recorded on the creation render binding.",
    "- Layers and keyframes get auto-generated ids. After creating or reopening a composition, call get_motion_composition to recover layer/keyframe/variable/effect/mask ids before editing them.",
    "- Variables let one value drive many layers: create_motion_variable then bind_motion_variable to a compatible target (e.g. text.content, shape.fill.color, transform.opacity).",
    "- Built-in template ids (apply_motion_template), animatable property names, easing names, effect/mask/modifier/light/expression types, and binding targets are all discoverable under the `motion` section of get_capabilities — read it before guessing ids or enum values. For agent-native creation scenes, call get_creation_capabilities to discover supported 3D object kinds, material models, environments, animation channels, and the preferred create/preview/sync workflow.",
    "- Import existing artwork with import_svg_composition, import_lottie_composition, or import_figma_composition; each creates a new composition.",
    "- For real GLB/glTF assets, call inspect_3d_model before editing so you know the meshes, bounds, materials, embedded animation clips, and armature/bone state. For articulated characters or cleanup, call probe_rigging_backend too; if it reports Blender available, use rig_humanoid_model / retargeting tools when present instead of faking limbs with separate primitives.",
    "- Agent-native creation state is stored separately from render layers: use list_creation_assets, list_creation_scenes, get_creation_asset, get_creation_scene, inspect_creation_product_parts, validate_creation_state, and render_creation_preview to inspect semantic assets/scenes before making follow-up edits. When adding product internals/details, changing scene lighting/environment, moving/restyling/changing material presets/surface detail/bevels/displacement/X-ray materials/geometry/animating/removing a semantic creation object, creating layered display stacks, creating camera modules, creating internal product layouts, creating cutaway planes, adding decals/brand marks, building editable 3D UI panels/screens, adding animated light sweeps, scattering repeated scene detail, creating exploded-view object motion, adding procedural cloth/flag motion, animating orbit/dolly/zoom camera motion, or adjusting the camera, prefer add_creation_product_part, add_creation_screen_stack, add_creation_camera_module, add_creation_product_internals, add_creation_light_sweep, set_creation_scene_environment, set_creation_object_transform, set_creation_object_material, apply_creation_material_preset, apply_creation_surface_detail, apply_creation_bevel, apply_creation_displacement, apply_creation_xray_material, add_creation_cutaway_plane, add_creation_decal, add_creation_ui_panel, scatter_creation_objects, set_creation_object_geometry, animate_creation_object, animate_creation_exploded_view, apply_creation_cloth_wave, remove_creation_scene_object, set_creation_camera, and animate_creation_camera so the persisted scene and bound scene3d render layer stay in sync.",
    "",
    "Recreating & animating a full UI (a website or app screen) from scratch:",
    "- You can rebuild ANY interface — nav bars, hero sections, cards, buttons, inputs, badges, avatars, lists, footers — as native motion layers, then animate them however you like and export.",
    "- Recommended workflow:",
    "  1. create_motion_composition at the target canvas size (e.g. 1920x1080 for web, 1080x1920 for mobile). Set backgroundColor to the page background.",
    "  2. Build component groups with add_motion_ui_component (button|card|input|nav-bar|avatar|badge|icon-button) for common atoms, and add_motion_layers for everything else. add_motion_layers takes an ARRAY of specs and creates them all in ONE call — use a `key` on each spec and `parentKey` to nest into groups, then read data.layerIds (keyed by your keys) to reference them later. Reconstruct a 40-layer page in a handful of calls, not 40.",
    "  3. arrange_motion_layers (stack-vertical | stack-horizontal | grid with columns/gap) to lay out nav links, card rows, and feature grids precisely; align_motion_layers and distribute_motion_layers for fine alignment.",
    "  4. set_motion_shape_style for exact looks: solid OR linear/radial gradient fills with stops, stroke (color/width/opacity/dash), per-shape cornerRadius, and drop-shadow — so any card/button/panel is reproducible.",
    "  5. import_image_layer to drop in real logos, screenshots, or icons from a URL or data: URI.",
    "  6. Animate: animate_motion_layers applies an entrance/exit/emphasis preset (slide-up-in, fade-in, scale-pop, etc.) to MANY layers at once with a `stagger` — e.g. 'stagger all the cards in with a slide-up'. Use animate_layer for bespoke per-property keyframes.",
    "  7. Leave the finished composition in Motion Creator. Only when the user wants it on their main video timeline or wants a rendered video file: insert_motion_into_editor, then export with export_video.",
    "- SEE YOUR WORK: after building or adjusting a reconstruction, call render_motion_frame (compositionId, optional timeSeconds, scale 1-2) to render the composition to an image and VISUALLY compare it against the source. Then correct layout, z-order (reorder_motion_layer), color, and text wrap; iterate until it matches.",
    "- Editing helpers: set_motion_layer_transform (static position/scale/rotation/opacity/anchor, no keyframes), reorder_motion_layer (front|back|forward|backward|to-index), update_motion_composition (name/size/fps/duration/background), import_motion_font (custom @font-face for text layers), set_motion_text_style (font/color/align/wrap maxWidth/verticalAlign/gradient fill/shadow/background pill). set_motion_shape_style also drives per-corner radii, conic gradients, gradient strokes, layered shadows, and shadow spread/inset. add_motion_effect supports backdrop-blur for frosted-glass panels. set_motion_scene3d_lighting tunes a scene3d layer's realtime (EEVEE-class) lighting + image-based environment: environment preset (studio|warm|cool|sunset|city|dark|none), environmentUrl (equirect .hdr/.exr/.jpg/.png for real reflections/lighting), environmentBackground, groundShadow, ambient/key/rim intensity, keyColor.",
    "- Coordinates are PIXELS with (x, y) at the layer CENTER; the composition origin is top-left. Discover shapeTypes, animationPresets, uiComponentTypes, layoutModes, fontFamilies, shapeStyleFeatures, and textStyleFeatures under get_capabilities motion.",
    "",
    `Current editor state: ${state}`,
    "",
    toCapabilityDoc()
  ].join("\n");
}

const genId = () => globalThis.crypto?.randomUUID?.() ?? `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const isDesktop = () => typeof window !== "undefined" && window.seenly-editor?.platform === "desktop";
let activeSeq = 0;
function undoStackSize() {
  try {
    return useProjectStore.getState().actionExecutor.getHistory().getUndoStackSize();
  } catch {
    return null;
  }
}
const useChatStore = create((set, get) => ({
  messages: [],
  status: "idle",
  conversation: [],
  pendingConfirm: null,
  error: null,
  abortController: null,
  lastTurnCommitted: false,
  lastTurnUndoSize: null,
  usage: { inputTokens: 0, outputTokens: 0 },
  send: async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const current = get();
    if (current.status === "running" || current.status === "awaiting_confirm") {
      return;
    }
    if (!useProjectStore.getState().hasOpenProject) {
      set({ error: "Open or create a project before chatting." });
      return;
    }
    const provider = useSettingsStore.getState().defaultLlmProvider;
    const storedModel = useSettingsStore.getState().llmModel;
    const model = modelsFor(provider).some((m) => m.id === storedModel) ? storedModel : defaultModelFor(provider);
    if (!isDesktop() && !isSessionUnlocked()) {
      set({ error: "Unlock secure storage to use your API key." });
      return;
    }
    let apiKey = "";
    try {
      apiKey = isDesktop() ? "" : await getSecret(provider) ?? "";
    } catch {
      set({ error: "Unlock secure storage to use your API key." });
      return;
    }
    if (!isDesktop() && !apiKey) {
      set({
        error: `No ${provider} API key configured. Add it in Settings → API Keys.`
      });
      return;
    }
    const userMessage = {
      id: genId(),
      role: "user",
      text: trimmed,
      toolCalls: []
    };
    const assistantMessage = {
      id: genId(),
      role: "assistant",
      text: "",
      toolCalls: []
    };
    const assistantId = assistantMessage.id;
    const controller = new AbortController();
    const seq = ++activeSeq;
    set((state) => ({
      messages: [...state.messages, userMessage, assistantMessage],
      conversation: [...state.conversation, { role: "user", content: trimmed }],
      status: "running",
      error: null,
      abortController: controller,
      pendingConfirm: null
    }));
    const updateAssistant = (fn) => {
      if (activeSeq !== seq) return;
      set((state) => ({
        messages: state.messages.map((m) => m.id === assistantId ? fn(m) : m)
      }));
    };
    const onEvent = (event) => {
      switch (event.type) {
        case "text_delta":
        case "turn_complete":
          updateAssistant((m) => ({ ...m, text: event.text || m.text }));
          break;
        case "tool_call":
          updateAssistant((m) => ({
            ...m,
            toolCalls: [
              ...m.toolCalls,
              {
                id: event.call.id,
                name: event.call.name,
                args: event.call.args,
                status: "running"
              }
            ]
          }));
          break;
        case "tool_result":
          updateAssistant((m) => ({
            ...m,
            toolCalls: m.toolCalls.map(
              (tc) => tc.id === event.call.id ? {
                ...tc,
                result: event.result,
                status: event.result.ok ? "done" : event.result.error?.code === "REJECTED" ? "rejected" : "error"
              } : tc
            )
          }));
          break;
        case "error":
          if (activeSeq === seq) set({ error: event.error.message });
          break;
      }
    };
    const host = getLiveEditorHost();
    const llm = makeBYOKClient({
      provider,
      model,
      apiKey,
      signal: controller.signal
    });
    const tools = provider === "anthropic" ? toAnthropicTools() : toOpenAITools();
    const autoConfirm = useSettingsStore.getState().agentAutoConfirm;
    const dryRun = useSettingsStore.getState().agentDryRun;
    const result = await runExclusive(
      () => runTurn({
        host,
        llm,
        tools,
        system: buildSystemPrompt(host),
        messages: get().conversation,
        dryRun,
        confirmGate: autoConfirm ? () => "approve_for_turn" : (call) => new Promise((resolve) => {
          set({ status: "awaiting_confirm", pendingConfirm: { call, resolve } });
        }),
        onEvent,
        turnLabel: "AI edit"
      })
    );
    if (activeSeq !== seq) return;
    const wasAborted = controller.signal.aborted;
    set((state) => ({
      conversation: result.messages,
      status: wasAborted ? "idle" : result.stoppedReason === "error" ? "error" : "idle",
      lastTurnCommitted: result.committed,
      lastTurnUndoSize: result.committed ? undoStackSize() : null,
      abortController: null,
      pendingConfirm: null,
      usage: {
        inputTokens: state.usage.inputTokens + result.usage.inputTokens,
        outputTokens: state.usage.outputTokens + result.usage.outputTokens
      },
      error: wasAborted ? null : result.stoppedReason === "error" ? state.error ?? "The AI turn failed." : state.error
    }));
  },
  resolveConfirm: (decision) => {
    const pending = get().pendingConfirm;
    if (!pending) return;
    set({ pendingConfirm: null, status: "running" });
    pending.resolve(decision);
  },
  stop: () => {
    const { abortController, pendingConfirm } = get();
    pendingConfirm?.resolve("reject");
    abortController?.abort();
    set({ pendingConfirm: null });
  },
  undoLastTurn: async () => {
    if (!get().lastTurnCommitted) return;
    const checkpoint = get().lastTurnUndoSize;
    if (checkpoint !== null && undoStackSize() !== checkpoint) {
      set({ lastTurnCommitted: false, lastTurnUndoSize: null });
      return;
    }
    await useProjectStore.getState().undo();
    set({ lastTurnCommitted: false, lastTurnUndoSize: null });
  },
  clearError: () => set({ error: null }),
  reset: () => {
    get().pendingConfirm?.resolve("reject");
    get().abortController?.abort();
    activeSeq++;
    set({
      messages: [],
      conversation: [],
      status: "idle",
      pendingConfirm: null,
      error: null,
      abortController: null,
      lastTurnCommitted: false,
      lastTurnUndoSize: null,
      usage: { inputTokens: 0, outputTokens: 0 }
    });
  }
}));

const PROVIDERS = [
  { id: "anthropic", label: "Anthropic" },
  { id: "openai", label: "OpenAI" }
];
function ProviderModelPicker({
  disabled = false
}) {
  const provider = useSettingsStore((s) => s.defaultLlmProvider);
  const model = useSettingsStore((s) => s.llmModel);
  const setProvider = useSettingsStore((s) => s.setDefaultLlmProvider);
  const setModel = useSettingsStore((s) => s.setLlmModel);
  const models = modelsFor(provider);
  const currentModel = models.some((m) => m.id === model) ? model : defaultModelFor(provider);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftSelectControl,
      {
        label: "LLM provider",
        isLabelHidden: true,
        size: "sm",
        width: "9rem",
        value: provider,
        isDisabled: disabled,
        options: PROVIDERS.map((p) => ({ value: p.id, label: p.label })),
        onChange: (value) => {
          const next = value;
          setProvider(next);
          setModel(defaultModelFor(next));
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftSelectControl,
      {
        label: "LLM model",
        isLabelHidden: true,
        size: "sm",
        width: "9rem",
        value: currentModel,
        isDisabled: disabled,
        options: models.map((m) => ({ value: m.id, label: m.label })),
        onChange: (value) => setModel(value)
      }
    )
  ] });
}

const STATUS_META = {
  running: {
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 12, className: "animate-spin" }),
    tint: "text-fg-2",
    label: "Running"
  },
  done: {
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12 }),
    tint: "text-status-success",
    label: "Done"
  },
  error: {
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 12 }),
    tint: "text-status-error",
    label: "Failed"
  },
  rejected: {
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { size: 12 }),
    tint: "text-fg-muted",
    label: "Skipped"
  }
};
function previewArgs(args) {
  const entries = Object.entries(args ?? {});
  if (entries.length === 0) return "";
  return entries.map(([k, v]) => {
    const raw = typeof v === "string" ? v : JSON.stringify(v);
    const value = raw.length > 40 ? `${raw.slice(0, 40)}…` : raw;
    return `${k}: ${value}`;
  }).join(", ");
}
function ToolCallCard({ call }) {
  const [open, setOpen] = reactExports.useState(false);
  const meta = STATUS_META[call.status];
  const hasDetail = Object.keys(call.args ?? {}).length > 0 || call.result !== void 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-md border border-border bg-bg-1/60 text-[11px]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      ToolcraftButton,
      {
        label: `${call.name} ${meta.label}`,
        variant: "ghost",
        isDisabled: !hasDetail,
        onClick: () => setOpen((v) => !v),
        className: "flex w-full items-center gap-1.5 px-2 py-1.5 text-left disabled:cursor-default",
        children: [
          hasDetail ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            ChevronRight,
            {
              size: 12,
              className: `shrink-0 text-fg-muted transition-transform ${open ? "rotate-90" : ""}`
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { size: 12, className: "shrink-0 text-fg-muted" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-fg", children: call.name }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: `ml-auto flex items-center gap-1 ${meta.tint}`, children: [
            meta.icon,
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", children: meta.label })
          ] })
        ]
      }
    ),
    open && hasDetail && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-border px-2 py-1.5", children: [
      Object.keys(call.args ?? {}).length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-0.5 text-[9px] uppercase tracking-wide text-fg-muted", children: "Arguments" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto whitespace-pre-wrap break-words rounded bg-bg-2 p-1.5 font-mono text-[10px] text-fg-2", children: JSON.stringify(call.args, null, 2) })
      ] }),
      call.result && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-0.5 text-[9px] uppercase tracking-wide text-fg-muted", children: "Result" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: call.result.ok ? "text-fg-2" : "text-status-error",
            children: [
              call.result.summary,
              call.result.error && !call.result.ok ? ` — ${call.result.error.message}` : ""
            ]
          }
        )
      ] })
    ] }),
    !open && Object.keys(call.args ?? {}).length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate px-2 pb-1.5 font-mono text-[10px] text-fg-muted", children: previewArgs(call.args) })
  ] });
}

function ChatMessage({
  message
}) {
  const isUser = message.role === "user";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md ${isUser ? "bg-bg-2 text-fg-2" : "bg-accent-soft text-accent"}`,
        children: isUser ? /* @__PURE__ */ jsxRuntimeExports.jsx(User, { size: 13 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { size: 13 })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-2", children: [
      message.text && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "whitespace-pre-wrap break-words text-[13px] leading-relaxed text-fg", children: message.text }),
      message.toolCalls.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: message.toolCalls.map((call) => /* @__PURE__ */ jsxRuntimeExports.jsx(ToolCallCard, { call }, call.id)) })
    ] })
  ] });
}

function ChatComposer() {
  const status = useChatStore((s) => s.status);
  const send = useChatStore((s) => s.send);
  const stop = useChatStore((s) => s.stop);
  const [text, setText] = reactExports.useState("");
  const busy = status === "running" || status === "awaiting_confirm";
  const submit = reactExports.useCallback(() => {
    const value = text.trim();
    if (!value || busy) return;
    setText("");
    void send(value);
  }, [text, busy, send]);
  const onKeyDown = reactExports.useCallback(
    (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    },
    [submit]
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-border p-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative rounded-lg border border-border bg-bg-2 transition-colors focus-within:border-accent", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftTextAreaControl,
        {
          label: "AI edit request",
          isLabelHidden: true,
          value: text,
          onChange: setText,
          onKeyDown,
          rows: 2,
          placeholder: "Ask the AI to edit your video…",
          inputClassName: "block w-full resize-none bg-transparent px-3 py-2 pr-11 text-[13px] text-fg outline-none placeholder:text-fg-muted"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-1.5 right-1.5", children: busy ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftIconButton,
        {
          label: "Stop",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Square, { size: 12, className: "fill-current", "aria-hidden": true }),
          size: "sm",
          variant: "destructive",
          onClick: stop,
          className: "grid h-7 w-7 place-items-center rounded-md bg-status-error/15 text-status-error transition-colors hover:bg-status-error/25"
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftIconButton,
        {
          label: "Send",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { size: 12, "aria-hidden": true }),
          size: "sm",
          variant: "primary",
          onClick: submit,
          isDisabled: !text.trim(),
          className: "grid h-7 w-7 place-items-center rounded-md bg-accent text-accent-fg transition-colors hover:bg-accent/90 disabled:opacity-40"
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 px-1 text-[10px] text-fg-muted", children: "Enter to send · Shift+Enter for a new line" })
  ] });
}

function InlineConfirmCard({ call }) {
  const resolveConfirm = useChatStore((s) => s.resolveConfirm);
  const argKeys = Object.keys(call.args ?? {});
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg border border-status-warning/40 bg-status-warning/10 p-2.5 text-[12px]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1 flex items-center gap-1.5 font-medium text-fg", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 13, className: "text-status-warning" }),
      "Confirm action"
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "supporting", color: "secondary", className: "mb-2 text-fg-2", children: [
      "The assistant wants to run",
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-fg", children: call.name }),
      ", which may modify your project or incur cost."
    ] }),
    argKeys.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mb-2 max-h-32 overflow-auto whitespace-pre-wrap break-words rounded bg-bg-2 p-1.5 font-mono text-[10px] text-fg-2", children: JSON.stringify(call.args, null, 2) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftButton,
        {
          label: "Approve",
          variant: "primary",
          size: "sm",
          onClick: () => resolveConfirm("approve"),
          className: "rounded-md bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-fg hover:bg-accent/90"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftButton,
        {
          label: "Approve all this turn",
          variant: "secondary",
          size: "sm",
          onClick: () => resolveConfirm("approve_for_turn"),
          className: "rounded-md bg-bg-2 px-2.5 py-1 text-[11px] font-medium text-fg-2 hover:bg-hover"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftButton,
        {
          label: "Reject",
          variant: "destructive",
          size: "sm",
          onClick: () => resolveConfirm("reject"),
          className: "rounded-md px-2.5 py-1 text-[11px] font-medium text-status-error hover:bg-status-error/10"
        }
      )
    ] })
  ] });
}

const SUGGESTIONS = [
  "Add a title that says 'Welcome' for the first 3 seconds",
  "Trim 2 seconds off the end of the first clip",
  "Add a fade-in to the opening clip",
  "List everything currently on my timeline"
];
function EmptyState({
  hasOpenProject
}) {
  const send = useChatStore((s) => s.send);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col items-center justify-center px-2 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-3 grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 18 }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[13px] font-medium text-fg", children: "Edit by chatting" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", className: "mt-1 max-w-[14rem] text-[11px] leading-relaxed text-fg-muted", children: hasOpenProject ? "Describe an edit in plain language and the AI will perform it on your timeline." : "Open or create a project, then describe edits in plain language." }),
    hasOpenProject && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 w-full space-y-1.5", children: SUGGESTIONS.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftButton,
      {
        label: s,
        variant: "ghost",
        size: "sm",
        onClick: () => void send(s),
        className: "w-full rounded-md border border-border bg-bg-1/60 px-2.5 py-1.5 text-left text-[11px] text-fg-2 transition-colors hover:border-accent/50 hover:bg-hover hover:text-fg"
      },
      s
    )) })
  ] });
}
function ChatPanel({
  onClose
}) {
  const messages = useChatStore((s) => s.messages);
  const status = useChatStore((s) => s.status);
  const error = useChatStore((s) => s.error);
  const pendingConfirm = useChatStore((s) => s.pendingConfirm);
  const lastTurnCommitted = useChatStore((s) => s.lastTurnCommitted);
  const usage = useChatStore((s) => s.usage);
  const undoLastTurn = useChatStore((s) => s.undoLastTurn);
  const reset = useChatStore((s) => s.reset);
  const clearError = useChatStore((s) => s.clearError);
  const hasOpenProject = useProjectStore((s) => s.hasOpenProject);
  const autoConfirm = useSettingsStore((s) => s.agentAutoConfirm);
  const setAutoConfirm = useSettingsStore((s) => s.setAgentAutoConfirm);
  const dryRun = useSettingsStore((s) => s.agentDryRun);
  const setDryRun = useSettingsStore((s) => s.setAgentDryRun);
  const totalTokens = usage.inputTokens + usage.outputTokens;
  const tokenLabel = totalTokens >= 1e3 ? `${(totalTokens / 1e3).toFixed(1)}k` : `${totalTokens}`;
  const busy = status === "running" || status === "awaiting_confirm";
  const scrollRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pendingConfirm, error]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col bg-bg-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center gap-2 border-b border-border px-3 py-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { size: 15, className: "shrink-0 text-accent" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-[13px] font-medium text-fg", children: "AI Editor" }),
      totalTokens > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "span",
        {
          title: `${usage.inputTokens} in · ${usage.outputTokens} out`,
          className: "shrink-0 rounded bg-bg-2 px-1.5 py-0.5 text-[10px] tabular-nums text-fg-muted",
          children: [
            tokenLabel,
            " tok"
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ml-auto flex items-center gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: dryRun ? "Dry-run on: plans without applying edits" : "Dry-run off",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(FlaskConical, { size: 14, "aria-hidden": true }),
            size: "sm",
            variant: dryRun ? "secondary" : "ghost",
            onClick: () => setDryRun(!dryRun),
            "aria-pressed": dryRun,
            className: `grid h-7 w-7 place-items-center rounded-md transition-colors ${dryRun ? "bg-accent-soft text-accent" : "text-fg-2 hover:bg-hover hover:text-fg"}`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: autoConfirm ? "Auto-approve on: destructive actions run without confirmation" : "Auto-approve off: destructive actions ask first",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { size: 14, "aria-hidden": true }),
            size: "sm",
            variant: autoConfirm ? "secondary" : "ghost",
            onClick: () => setAutoConfirm(!autoConfirm),
            "aria-pressed": autoConfirm,
            className: `grid h-7 w-7 place-items-center rounded-md transition-colors ${autoConfirm ? "bg-accent-soft text-accent" : "text-fg-2 hover:bg-hover hover:text-fg"}`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderModelPicker, { disabled: busy }),
        lastTurnCommitted && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: "Undo last AI turn",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Undo2, { size: 14, "aria-hidden": true }),
            size: "sm",
            variant: "ghost",
            onClick: () => void undoLastTurn(),
            className: "grid h-7 w-7 place-items-center rounded-md text-fg-2 transition-colors hover:bg-hover hover:text-fg"
          }
        ),
        messages.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: "Clear conversation",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14, "aria-hidden": true }),
            size: "sm",
            variant: "ghost",
            onClick: reset,
            isDisabled: busy,
            className: "grid h-7 w-7 place-items-center rounded-md text-fg-2 transition-colors hover:bg-hover hover:text-fg disabled:opacity-40"
          }
        ),
        onClose && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: "Close",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14, "aria-hidden": true }),
            size: "sm",
            variant: "ghost",
            onClick: onClose,
            className: "grid h-7 w-7 place-items-center rounded-md text-fg-2 transition-colors hover:bg-hover hover:text-fg"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        ref: scrollRef,
        className: "min-h-0 flex-1 space-y-4 overflow-y-auto p-3",
        children: [
          messages.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { hasOpenProject }) : messages.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsx(ChatMessage, { message: m }, m.id)),
          pendingConfirm && /* @__PURE__ */ jsxRuntimeExports.jsx(InlineConfirmCard, { call: pendingConfirm.call }),
          error && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 rounded-lg border border-status-error/40 bg-status-error/10 p-2.5 text-[12px] text-status-error", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 break-words", children: error }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ToolcraftIconButton,
              {
                label: "Clear error",
                icon: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 13, "aria-hidden": true }),
                size: "sm",
                variant: "ghost",
                onClick: clearError,
                className: "shrink-0 text-status-error/70 transition-colors hover:text-status-error"
              }
            )
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ChatComposer, {})
  ] });
}

export { ChatPanel, ChatPanel as default };
