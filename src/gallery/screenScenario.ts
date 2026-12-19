// One coherent library, for the whole-screen specimens (`?screen=<id>`).
//
// WHY ONE SCENARIO. Each screen reads its own command, but a reader sees them
// side by side: the sidebar badge, the Library page's duplicates line, the
// Organize duplicates card and the Duplicates screen all describe the SAME
// duplicate groups. Fixtures written per screen drift apart, and a count that
// disagrees with what is listed under it is this project's recurring defect (the
// nav badge, PR #54). So every answer below is DERIVED from the lists in the
// first section, the way the engine derives it, and nothing restates a count by
// hand. `__tests__/screenSpecimens.test.tsx` checks the agreements.
//
// WHY THESE WORDS. Group headlines, group reasons, op rationales, warning
// sentences, chip labels and preset example paths copy the engine's own
// templates (crates/abo-core/src/plan/query.rs and builder.rs,
// classify/overview.rs, plan/templates.rs), so a screenshot shows sentences the
// app can actually produce. Where the engine's output reads oddly, it is copied
// anyway: the staging card says "Leave the 0 sorting piles" because staging ops
// are no-ops and never count as changes. Photographing the app as it is means
// keeping that.
//
// The engine does NOT produce the book list. Titles, authors and sizes are
// invented to read like a real, mostly organized library of about a thousand
// books. Dates are fixed so a screenshot is the same on any day it is taken.
import type {
  AppSettings,
  ApplyOpExecutedPayload,
  BookExample,
  DuplicateCopyView,
  DuplicateGroupCard,
  DuplicatesReviewView,
  HistoryEntry,
  JobStatus,
  LibraryOverview,
  PlanGroupView,
  PlanOpView,
  PlanOpsPage,
  PlanReview,
  Preset,
  PresetExampleView,
  ProblemMetric,
  Ruleset,
  RulesetDetail,
  SeriesCluster,
} from "@/lib/bindings";

const ROOT = "E:\\Books - Audio";
const ARCHIVE = "E:\\Audiobook Archive";
const MB = 1024 ** 2;
const GB = 1024 ** 3;

export const SCAN_ID = 31;
export const PLAN_ID = 58;
/** The practice run the Apply specimen starts. One more than the newest History row. */
export const APPLY_JOB_ID = 24;

// -- the library, as lists --------------------------------------------------

/** Audiobook files sitting loose at the library root ("loose books"). */
const LOOSE: readonly { author: string; title: string; mb: number }[] = [
  { author: "Andy Weir", title: "The Martian", mb: 391 },
  { author: "Madeline Miller", title: "Circe", mb: 452 },
  { author: "James Clear", title: "Atomic Habits", mb: 287 },
  { author: "Trevor Noah", title: "Born a Crime", mb: 512 },
  { author: "Matt Haig", title: "The Midnight Library", mb: 498 },
  { author: "Kazuo Ishiguro", title: "Klara and the Sun", mb: 534 },
  { author: "Susanna Clarke", title: "Piranesi", mb: 311 },
  { author: "Daniel Kahneman", title: "Thinking, Fast and Slow", mb: 1104 },
  { author: "Michelle Obama", title: "Becoming", mb: 1035 },
];

/** Folders whose names carry download noise ("messy names"). */
const MESSY: readonly {
  author: string;
  noisy: string;
  clean: string;
  noise: string;
  mb: number;
  warning?: string;
}[] = [
  { author: "Ursula K. Le Guin", noisy: "A Wizard of Earthsea [Unabridged] {64kbps m4b}", clean: "A Wizard of Earthsea", noise: "[Unabridged] {64kbps m4b}", mb: 214 },
  { author: "Agatha Christie", noisy: "Murder on the Orient Express (2017) 1126MB", clean: "Murder on the Orient Express (2017)", noise: "1126MB", mb: 1126 },
  { author: "Tana French", noisy: "In the Woods - AudioBook [MP3 128]", clean: "In the Woods", noise: "- AudioBook [MP3 128]", mb: 1388 },
  { author: "Neil Gaiman", noisy: "Norse Mythology_64k_m4b", clean: "Norse Mythology", noise: "_64k_m4b", mb: 186 },
  { author: "Terry Pratchett", noisy: "Guards! Guards! [M4B 64kbps]", clean: "Guards! Guards!", noise: "[M4B 64kbps]", mb: 301 },
  { author: "Kim Stanley Robinson", noisy: "The Ministry for the Future (Retail) 768MB", clean: "The Ministry for the Future", noise: "(Retail) 768MB", mb: 768 },
  { author: "Brandon Sanderson", noisy: "Elantris [AAC 64k]", clean: "Elantris", noise: "[AAC 64k]", mb: 1270 },
  { author: "Octavia E. Butler", noisy: "Parable of the Sower {Audible rip}", clean: "Parable of the Sower", noise: "{Audible rip}", mb: 342 },
  { author: "Hilary Mantel", noisy: "Wolf Hall - Unabridged - 1536 MB - m4b", clean: "Wolf Hall", noise: "- Unabridged - 1536 MB - m4b", mb: 1536 },
  {
    author: "Susanna Clarke",
    noisy:
      "Jonathan Strange and Mr Norrell [Unabridged] [Simon Prebble] [Bloomsbury Audio] [M4B] [64kbps] [32h 10m] [Retail Release]",
    clean: "Jonathan Strange and Mr Norrell",
    noise: "[Unabridged] [Simon Prebble] [Bloomsbury Audio] [M4B] [64kbps] [32h 10m] [Retail Release]",
    mb: 912,
    // The engine's own sentence for this validation code (query.rs warning_text_for).
    warning:
      "This location's file path is quite long. It will still work, but a few older Windows tools may not handle it well.",
  },
];

/** Box-set folders holding several complete books ("box sets"). */
const BOX_SETS: readonly {
  author: string;
  folder: string;
  series: string;
  books: readonly { index: number; year: number; title: string; mb: number }[];
}[] = [
  {
    author: "James S. A. Corey",
    folder: "The Expanse 1-3 Box Set",
    series: "The Expanse",
    books: [
      { index: 1, year: 2011, title: "Leviathan Wakes", mb: 1012 },
      { index: 2, year: 2012, title: "Caliban's War", mb: 1104 },
      { index: 3, year: 2013, title: "Abaddon's Gate", mb: 1049 },
    ],
  },
  {
    author: "Douglas Adams",
    folder: "Hitchhiker's Trilogy (Complete)",
    series: "The Hitchhiker's Guide to the Galaxy",
    books: [
      { index: 1, year: 1979, title: "The Hitchhiker's Guide to the Galaxy", mb: 271 },
      { index: 2, year: 1980, title: "The Restaurant at the End of the Universe", mb: 254 },
      { index: 3, year: 1982, title: "Life, the Universe and Everything", mb: 262 },
    ],
  },
];

/** A download package holding books by several authors ("bundles"). */
const BUNDLE = {
  name: "Hugo Award Winners Collection",
  books: [
    { author: "Ursula K. Le Guin", title: "The Left Hand of Darkness", mb: 404 },
    { author: "Dan Simmons", title: "Hyperion", mb: 1187 },
    { author: "Cixin Liu", title: "The Three-Body Problem", mb: 668 },
  ],
} as const;

/** Sorting folders the engine leaves for a later step ("staging"). */
const STAGING: readonly string[] = ["_incoming", "_to sort"];

/** Folders with nothing in them ("empty folders"). */
const EMPTY: readonly string[] = [
  "Brandon Sanderson\\Mistborn\\temp",
  "Jim Butcher\\The Dresden Files\\Book 03 - Grave Peril\\artwork",
  "Michael Lewis\\New folder",
  "Neil Gaiman\\Coraline\\Extras",
  "Old Downloads",
  "Stephen King\\New folder (2)",
  "Terry Pratchett\\Discworld\\_old",
];

type CopyCheck = "not-checked" | "checked" | "could-not-read";

/** Books found in more than one place. One per card state the screen has. */
const DUPLICATES: readonly {
  book: string;
  file: string;
  bytes: number;
  paths: readonly string[];
  check: CopyCheck | readonly CopyCheck[];
  keeper?: number;
}[] = [
  {
    book: "Dune",
    file: "Dune.m4b",
    bytes: 903_241_728,
    paths: ["Frank Herbert\\Dune", "_incoming\\Dune"],
    check: "not-checked",
  },
  {
    book: "The Name of the Wind",
    file: "The Name of the Wind.m4b",
    bytes: 1_441_792_000,
    paths: ["Patrick Rothfuss\\The Kingkiller Chronicle\\Book 1 - 2007 - The Name of the Wind", "_to sort\\Rothfuss"],
    check: "not-checked",
  },
  {
    book: "Project Hail Mary",
    file: "Project Hail Mary.m4b",
    bytes: 611_244_032,
    paths: ["Andy Weir\\Project Hail Mary", "_incoming"],
    check: "checked",
  },
  {
    book: "The Hobbit",
    file: "The Hobbit.m4b",
    bytes: 388_190_208,
    paths: ["J. R. R. Tolkien\\The Hobbit", "_incoming\\hobbit", "_to sort\\Tolkien\\The Hobbit"],
    check: "checked",
    keeper: 0,
  },
  {
    book: "Sapiens",
    file: "Sapiens.m4b",
    bytes: 1_052_770_304,
    paths: ["Yuval Noah Harari\\Sapiens", "Yuval Noah Harari\\Sapiens (2015)"],
    check: "not-checked",
  },
  {
    book: "Educated",
    file: "Educated.m4b",
    bytes: 297_540_101,
    paths: ["Tara Westover\\Educated", "_incoming\\Educated"],
    check: ["checked", "could-not-read"],
  },
];

/** Series folders already in good shape, shown as spines on the Library page. */
const SERIES: readonly { name: string; author: string; books: number }[] = [
  { name: "Discworld", author: "Terry Pratchett", books: 41 },
  { name: "The Dresden Files", author: "Jim Butcher", books: 17 },
  { name: "The Wheel of Time", author: "Robert Jordan", books: 15 },
  { name: "Harry Potter", author: "J. K. Rowling", books: 7 },
  { name: "Mistborn", author: "Brandon Sanderson", books: 7 },
  { name: "The Stormlight Archive", author: "Brandon Sanderson", books: 5 },
];

const TOTAL_BOOKS = 1022;
const TOTAL_BYTES = 297 * GB;

// -- the plan (Organize) ----------------------------------------------------

function field(name: string, value: string, confidence = "high") {
  return { field: name, value, confidence };
}

function buildOps(): PlanOpView[] {
  const ops: PlanOpView[] = [];
  let id = 1;
  const push = (op: Omit<PlanOpView, "id" | "approval" | "kind_reason" | "validation_reason"> &
    Partial<Pick<PlanOpView, "kind_reason" | "validation_reason">>) => {
    ops.push({ kind_reason: null, validation_reason: null, ...op, id: id++, approval: "pending" });
  };

  for (const name of STAGING) {
    push({
      group: "staging",
      kind: "no-op",
      kind_reason: "staging",
      source_path: `${ROOT}\\${name}`,
      target_path: "",
      rationale:
        "This is a staging or inbox area; its contents are separated into books in a later step, not moved automatically now.",
      confidence: "high",
      byte_size: 0,
      validation: "valid",
      warning_text: null,
      matched_pattern: null,
      extracted_fields: [],
      stripped_noise: null,
    });
  }

  for (const book of LOOSE) {
    const file = `${book.author} - ${book.title}.m4b`;
    const folder = `${book.author}\\${book.title}`;
    push({
      group: "loose-books",
      kind: "move",
      source_path: `${ROOT}\\${file}`,
      target_path: `${ROOT}\\${folder}\\${file}`,
      rationale: `This audiobook is sitting loose at the library root; move it into "${folder}".`,
      confidence: "high",
      byte_size: book.mb * MB,
      validation: "valid",
      warning_text: null,
      matched_pattern: { id: "pattern-2", name: "Author - Title" },
      extracted_fields: [field("title", book.title), field("author", book.author)],
      stripped_noise: null,
    });
  }

  for (const folder of MESSY) {
    push({
      group: "messy-names",
      kind: "rename",
      source_path: `${ROOT}\\${folder.author}\\${folder.noisy}`,
      target_path: `${ROOT}\\${folder.author}\\${folder.clean}`,
      rationale: `Remove ripper and size markers from the folder name, renaming it to "${folder.clean}".`,
      confidence: folder.warning ? "medium" : "high",
      byte_size: folder.mb * MB,
      validation: folder.warning ? "warning" : "valid",
      validation_reason: folder.warning ? "path-length-near-260" : null,
      warning_text: folder.warning ?? null,
      matched_pattern: { id: "pattern-8", name: "Title (bare, fallback)" },
      extracted_fields: [field("title", folder.clean, folder.warning ? "medium" : "high")],
      stripped_noise: folder.noise,
    });
  }

  for (const set of BOX_SETS) {
    for (const book of set.books) {
      const name = `Book ${book.index} - ${book.year} - ${book.title}`;
      push({
        group: "box-sets",
        kind: "move",
        source_path: `${ROOT}\\${set.author}\\${set.folder}\\0${book.index} ${book.title}`,
        target_path: `${ROOT}\\${set.author}\\${set.series}\\${name}`,
        rationale: `This folder holds several complete books; move this one into its own folder "${name}".`,
        confidence: "high",
        byte_size: book.mb * MB,
        validation: "valid",
        warning_text: null,
        // The engine omits the re-derived pattern for box sets and bundles: the
        // author is inherited from the parent folder, not read from this name.
        matched_pattern: null,
        extracted_fields: [],
        stripped_noise: null,
      });
    }
  }

  for (const book of BUNDLE.books) {
    const folder = `${book.author}\\${book.title}`;
    push({
      group: "bundles",
      kind: "move",
      source_path: `${ROOT}\\${BUNDLE.name}\\${book.title}`,
      target_path: `${ROOT}\\${folder}`,
      rationale: `Extract this book from the collection bundle "${BUNDLE.name}" into "${folder}".`,
      confidence: "high",
      byte_size: book.mb * MB,
      validation: "valid",
      warning_text: null,
      matched_pattern: null,
      extracted_fields: [],
      stripped_noise: null,
    });
  }
  push({
    group: "bundles",
    kind: "quarantine",
    source_path: `${ROOT}\\${BUNDLE.name}`,
    target_path: `${ARCHIVE}\\${BUNDLE.name}`,
    rationale: `The collection bundle "${BUNDLE.name}" is empty after its books were extracted; the empty shell moves to the Archive (never deleted).`,
    confidence: "high",
    byte_size: 0,
    validation: "valid",
    warning_text: null,
    matched_pattern: null,
    extracted_fields: [],
    stripped_noise: null,
  });

  for (const path of EMPTY) {
    push({
      group: "empty-folders",
      kind: "rmdir-empty",
      source_path: `${ROOT}\\${path}`,
      target_path: `${ROOT}\\${path}`,
      rationale: "This folder holds no audiobooks and no other content; remove the empty folder.",
      confidence: "high",
      byte_size: 0,
      validation: "valid",
      warning_text: null,
      matched_pattern: null,
      extracted_fields: [],
      stripped_noise: null,
    });
  }

  return ops;
}

export const PLAN_OPS: readonly PlanOpView[] = buildOps();

/** The kinds that count as a change on a card (query.rs CHANGE_KINDS). */
const CHANGE_KINDS = new Set(["move", "rename", "quarantine", "rmdir-empty"]);

const GROUP_ORDER = [
  ["staging", "staging"],
  ["loose-books", "loose books"],
  ["messy-names", "messy names"],
  ["box-sets", "box sets"],
  ["bundles", "bundles"],
  ["copies", "duplicates"],
  ["empty-folders", "empty folders"],
] as const;

type GroupSlug = (typeof GROUP_ORDER)[number][0];

/** query.rs group_headline, word for word. */
function headline(group: GroupSlug, n: number): string {
  switch (group) {
    case "staging":
      return n === 1
        ? "Leave the 1 sorting pile for a later step"
        : `Leave the ${n} sorting piles for a later step`;
    case "loose-books":
      return `Give ${n} loose books their own folders`;
    case "messy-names":
      return `Clean up ${n} messy folder names`;
    case "box-sets":
      return `Split ${n} books out of their box-set folders`;
    case "bundles":
      return `Unpack ${n} books out of collection bundles`;
    case "copies":
      return `Move ${n} duplicate copies to the Archive`;
    case "empty-folders":
      return `Sweep out ${n} empty folders`;
  }
}

/** query.rs group_reason, word for word. */
const REASON: Record<GroupSlug, string> = {
  staging:
    "These are work-in-progress or sorting folders mixed in with finished books. They move to a Staging area next to the library so Audiobookshelf stops trying to read them; nothing inside them changes.",
  "loose-books":
    "These audiobooks are sitting as single files instead of their own folder. Each one moves into its own folder, named for its author and title.",
  "messy-names":
    "These folder names carry leftover labels from wherever they came from, like bitrates and file sizes. The books do not move; only the names change.",
  "box-sets":
    "These folders hold several complete books at once, so Audiobookshelf reads the whole folder as one giant book. Each book gets its own folder inside the series.",
  bundles:
    "These are download packages, not books in your library. The books inside move to their authors; the collection they came from is remembered in the report.",
  copies:
    "Exact copies of the same book, found in more than one place. Before anything moves to the Archive, every pair is double-checked byte by byte so a near-miss is never mistaken for a copy.",
  "empty-folders":
    "These folders hold no audio at all - leftover placeholders from an earlier organization.",
};

const NOTHING_TO_DO = "Nothing to do here this time - your library already matches this group.";

/** query.rs build_group_view, for the six groups built from plan ops. */
function groupView(group: GroupSlug, label: string): PlanGroupView {
  if (group === "copies") return copiesGroupView();
  const changes = PLAN_OPS.filter((op) => op.group === group && CHANGE_KINDS.has(op.kind));
  const actionable = changes.filter((op) => op.validation !== "blocked" && op.approval !== "excluded");
  const empty = changes.length === 0;
  return {
    group,
    label,
    headline: headline(group, changes.length),
    reason: empty ? NOTHING_TO_DO : REASON[group],
    op_count: changes.length,
    actionable_count: actionable.length,
    byte_size: changes.reduce((sum, op) => sum + op.byte_size, 0),
    status: empty ? "checking" : "included",
    warning_count: changes.filter((op) => op.validation === "warning").length,
    blocked_count: changes.filter((op) => op.validation === "blocked").length,
  };
}

// -- duplicates -------------------------------------------------------------

function copyView(entryId: number, path: string, bytes: number, check: CopyCheck, keeper: boolean): DuplicateCopyView {
  return {
    entry_id: entryId,
    path,
    size_bytes: bytes,
    check,
    check_label:
      check === "checked" ? "contents checked" : check === "could-not-read" ? "could not be read" : "not checked yet",
    check_reason: check === "could-not-read" ? "os error 5: access is denied" : null,
    suggested_keeper: keeper,
  };
}

function buildDuplicateGroups(): DuplicateGroupCard[] {
  let entryId = 500;
  return DUPLICATES.map((dupe) => {
    const copies = dupe.paths.map((folder, i) => {
      const check = typeof dupe.check === "string" ? dupe.check : dupe.check[i];
      return copyView(entryId++, `${ROOT}\\${folder}\\${dupe.file}`, dupe.bytes, check, i === 0);
    });
    const verified = copies.every((c) => c.check === "checked");
    return {
      book: dupe.book,
      group_key: `${dupe.file}|${dupe.bytes}`,
      method: "exact-basename-size",
      found_by: "same file name and size",
      copies,
      copy_count: copies.length,
      candidate_bytes_estimate: dupe.bytes * copies.length,
      keeper_reason: "the copies were equivalent, so the first one is kept",
      content_verified: verified,
      confirmed_keeper: dupe.keeper === undefined ? null : copies[dupe.keeper].entry_id,
    };
  });
}

export const DUPLICATE_GROUPS: readonly DuplicateGroupCard[] = buildDuplicateGroups();

const DUPLICATE_BYTES = DUPLICATE_GROUPS.reduce((sum, g) => sum + g.candidate_bytes_estimate, 0);

export const DUPLICATES_REVIEW: DuplicatesReviewView = {
  scan_id: SCAN_ID,
  groups: [...DUPLICATE_GROUPS],
  group_count: DUPLICATE_GROUPS.length,
  copy_count: DUPLICATE_GROUPS.reduce((sum, g) => sum + g.copy_count, 0),
  candidate_bytes_estimate: DUPLICATE_BYTES,
};

/** query.rs copies_group_view: built from the duplicate groups, always held. */
function copiesGroupView(): PlanGroupView {
  return {
    group: "copies",
    label: "duplicates",
    headline: headline("copies", DUPLICATE_GROUPS.length),
    reason: REASON.copies,
    op_count: DUPLICATE_GROUPS.length,
    actionable_count: 0,
    byte_size: DUPLICATE_BYTES,
    status: "checking",
    warning_count: 0,
    blocked_count: 0,
  };
}

export const PLAN_GROUPS: readonly PlanGroupView[] = GROUP_ORDER.map(([slug, label]) => groupView(slug, label));

export const PLAN_REVIEW: PlanReview = { plan_id: PLAN_ID, scan_id: SCAN_ID, groups: [...PLAN_GROUPS] };

export const PLAN_OPS_PAGE: PlanOpsPage = { ops: [...PLAN_OPS], total: PLAN_OPS.length, truncated: false };

/** What the Organize footer totals: actionable changes in the included groups. */
export const PLAN_CHANGE_TOTAL = PLAN_GROUPS.filter((g) => g.status === "included").reduce(
  (sum, g) => sum + g.actionable_count,
  0,
);

// -- the Library page -------------------------------------------------------

function buildOverview(): LibraryOverview {
  let entryId = 100;
  const looseBytes = LOOSE.reduce((sum, b) => sum + b.mb * MB, 0);
  const messyBytes = MESSY.reduce((sum, f) => sum + f.mb * MB, 0);

  // overview.rs collects one example per book needing work, in this order, then
  // caps the list. The chip words are the engine's.
  const looseExamples: BookExample[] = LOOSE.map((b) => ({
    entry_id: entryId++,
    title: b.title,
    author: b.author,
    reason: { kind: "warn", text: "loose file" },
  }));
  const messyExamples: BookExample[] = MESSY.map((f) => ({
    entry_id: entryId++,
    title: f.clean,
    author: f.author,
    reason: { kind: "warn", text: "messy name" },
  }));
  const duplicateExamples: BookExample[] = DUPLICATE_GROUPS.map((g) => ({
    entry_id: entryId++,
    title: g.book,
    author: authorOfDuplicate(g),
    reason: { kind: "alert", text: `${g.copy_count} copies` },
  }));
  const boxSetExamples: BookExample[] = BOX_SETS.map((s) => ({
    entry_id: entryId++,
    title: s.folder,
    author: s.author,
    reason: { kind: "alert", text: `${s.books.length} books, 1 folder` },
  }));
  const needsWork = [...looseExamples, ...messyExamples, ...duplicateExamples, ...boxSetExamples];

  // Interleave the first few of each kind, so the first row shows the range of
  // problems rather than nine loose files in a row.
  const worthALook: BookExample[] = [];
  for (let i = 0; worthALook.length < 8 && i < needsWork.length; i++) {
    for (const list of [looseExamples, duplicateExamples, messyExamples, boxSetExamples]) {
      if (list[i] && worthALook.length < 8) worthALook.push(list[i]);
    }
  }

  const series: SeriesCluster[] = SERIES.map((s) => ({
    entry_id: entryId++,
    name: s.name,
    author: s.author,
    book_count: s.books,
  }));

  const problems: ProblemMetric[] = [
    { problem: "loose-root-books", unit: "files", count: LOOSE.length, byte_total: looseBytes },
    { problem: "noisy-names", unit: "folders", count: MESSY.length, byte_total: messyBytes },
    { problem: "empty-folders", unit: "folders", count: EMPTY.length, byte_total: 0 },
    {
      problem: "duplicate-candidate-groups",
      unit: "groups",
      count: DUPLICATE_GROUPS.length,
      byte_total: DUPLICATE_BYTES,
    },
  ];
  const problem = (id: string) => problems.find((p) => p.problem === id)!;

  return {
    scan_id: SCAN_ID,
    total_books: TOTAL_BOOKS,
    total_bytes: TOTAL_BYTES,
    needs_tidy_books: needsWork.length,
    worth_a_look: worthALook,
    series,
    good_news: {
      already_tidy_books: TOTAL_BOOKS - needsWork.length,
      series_shelved: series.length,
      empty_folders: problem("empty-folders").count,
      duplicate_groups: problem("duplicate-candidate-groups").count,
      duplicate_bytes: problem("duplicate-candidate-groups").byte_total,
    },
    metrics: {
      per_class: [
        { class: "book", folder_count: 981, byte_total: 288 * GB },
        { class: "series-container", folder_count: series.length, byte_total: 61 * GB },
        { class: "multi-book-suspect", folder_count: BOX_SETS.length, byte_total: 4 * GB },
        { class: "pack-container", folder_count: 1, byte_total: 2 * GB },
        { class: "staging", folder_count: STAGING.length, byte_total: 5 * GB },
        { class: "empty", folder_count: EMPTY.length, byte_total: 0 },
      ],
      problems,
      total_bytes: TOTAL_BYTES,
    },
  };
}

function authorOfDuplicate(group: DuplicateGroupCard): string | null {
  // The keeper's folder is "<Author>\<Book>", one level under the library root.
  const relative = group.copies[0].path.slice(ROOT.length + 1);
  return relative.split("\\")[0] ?? null;
}

export const OVERVIEW: LibraryOverview = buildOverview();

// -- Apply: a practice run part way through ---------------------------------

/** The included, actionable ops, in plan order: what the run walks. */
const RUN_OPS = PLAN_OPS.filter((op) => {
  const group = PLAN_GROUPS.find((g) => g.group === op.group);
  return group?.status === "included" && CHANGE_KINDS.has(op.kind) && op.validation !== "blocked";
});

/** How far the practice run has got when the screen is photographed. */
const APPLY_DONE = 23;

/** exec/mod.rs display_label: the last component of the source path, cut at its
 *  last dot for moves, renames and Archive moves. The cut applies to folder
 *  names too, so a folder called "Dune 1.1GB" would read "Dune 1" in the feed.
 *  The rule is copied as the engine has it; the folder names above simply carry
 *  no dots, so every screenshot is not showing that engine defect. */
function labelOf(op: PlanOpView): string {
  const last = op.source_path.split(/[/\\]/).pop() ?? op.source_path;
  if (op.kind === "move" || op.kind === "rename" || op.kind === "quarantine") {
    const dot = last.lastIndexOf(".");
    if (dot > 0) return last.slice(0, dot);
  }
  return last;
}

export const APPLY_EVENTS: readonly ApplyOpExecutedPayload[] = RUN_OPS.slice(0, APPLY_DONE).map((op, i) => ({
  job_id: APPLY_JOB_ID,
  op_id: op.id,
  kind: op.kind,
  label: labelOf(op),
  done_count: i + 1,
  total: RUN_OPS.length,
}));

export const APPLY_STATUS: JobStatus = {
  job_id: APPLY_JOB_ID,
  state: "running",
  error_code: null,
  blocks_further_tidying: false,
  discrepancy_count: 0,
  paused: false,
  done_count: APPLY_EVENTS.length,
  total: RUN_OPS.length,
};

// -- History ------------------------------------------------------------------

export const HISTORY: readonly HistoryEntry[] = [
  {
    jobId: 23,
    mode: "dry-run",
    state: "done",
    startedAt: "2026-12-17T19:42:08Z",
    finishedAt: "2026-12-17T19:43:51Z",
    changesMade: 0,
    undo: { kind: "practice-run" },
  },
  {
    jobId: 21,
    mode: "real",
    state: "done",
    startedAt: "2026-12-14T10:05:33Z",
    finishedAt: "2026-12-14T10:31:12Z",
    changesMade: 58,
    undo: { kind: "put-everything-back", manifest_id: 9 },
  },
  {
    jobId: 19,
    mode: "real",
    state: "stopped",
    startedAt: "2026-12-09T21:17:45Z",
    finishedAt: "2026-12-09T21:24:02Z",
    changesMade: 17,
    undo: { kind: "put-recent-changes-back", op_ids: Array.from({ length: 17 }, (_, i) => 1201 + i) },
  },
  {
    jobId: 18,
    mode: "dry-run",
    state: "done",
    startedAt: "2026-12-09T21:02:10Z",
    finishedAt: "2026-12-09T21:03:40Z",
    changesMade: 0,
    undo: { kind: "practice-run" },
  },
  {
    jobId: 15,
    mode: "real",
    state: "failed",
    startedAt: "2026-11-28T16:40:19Z",
    finishedAt: null,
    changesMade: 4,
    undo: { kind: "needs-a-look" },
  },
  {
    jobId: 12,
    mode: "real",
    state: "done",
    startedAt: "2026-11-21T09:12:57Z",
    finishedAt: "2026-11-21T09:13:04Z",
    changesMade: 0,
    undo: { kind: "nothing-to-put-back" },
  },
];

// -- Settings -------------------------------------------------------------------

/** The persisted settings. `library_root: null` is the first-run state. */
export function settingsFor(theme: string, libraryRoot: string | null = ROOT): AppSettings {
  return {
    library_root: libraryRoot,
    set_aside_root: ARCHIVE,
    reports_root: null,
    theme,
    scan_retention_count: 5,
  };
}

/** The shipped default ruleset (ruleset.rs Default impls). */
export const ACTIVE_RULESET: RulesetDetail = {
  id: 1,
  name: "Default",
  is_active: true,
  ruleset: {
    schema_version: 1,
    naming: { preset: "abs-author-first", series_index_width: 1 },
    structure: {
      one_book_per_folder: true,
      pack_shell: "quarantine",
      sidecars: "keep-with-book",
      clutter: {
        ebook: "keep",
        cover: "keep",
        nfo: "keep",
        sfv: "keep",
        playlist: "keep",
        weblink: "keep",
      },
      preferred_format: "m4b",
      empty_folder_removal: true,
    },
    cleanup: { strip_noise: true },
  } satisfies Ruleset,
};

/** templates.rs example_path for its fixed example book, at a given index width. */
export function presetExamples(seriesIndexWidth: number): PresetExampleView[] {
  const index = "1".padStart(Math.max(1, seriesIndexWidth), "0");
  const series = `Brandon Sanderson\\The Stormlight Archive\\Book ${index} - 2010 - The Way of Kings`;
  const paths: Record<Preset, string> = {
    "abs-author-first": series,
    "title-first": "The Way of Kings - Brandon Sanderson (2010)",
    "hybrid-genre": `Fantasy\\${series}`,
  };
  return (Object.keys(paths) as Preset[]).map((preset) => ({ preset, example_path: paths[preset] }));
}
