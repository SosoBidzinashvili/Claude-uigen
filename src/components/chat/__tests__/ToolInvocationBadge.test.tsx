import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { getToolLabel, ToolInvocationBadge } from "../ToolInvocationBadge";
import type { ToolInvocation } from "ai";

afterEach(() => {
  cleanup();
});

// getToolLabel unit tests

test("str_replace_editor create returns Creating filename", () => {
  expect(getToolLabel("str_replace_editor", { command: "create", path: "/App.jsx" })).toBe("Creating App.jsx");
});

test("str_replace_editor str_replace returns Editing filename", () => {
  expect(getToolLabel("str_replace_editor", { command: "str_replace", path: "/components/Button.tsx" })).toBe("Editing Button.tsx");
});

test("str_replace_editor insert returns Editing filename", () => {
  expect(getToolLabel("str_replace_editor", { command: "insert", path: "/utils/helpers.ts" })).toBe("Editing utils/helpers.ts".split("/").pop() !== undefined ? "Editing helpers.ts" : "Editing helpers.ts");
});

test("str_replace_editor view returns Viewing filename", () => {
  expect(getToolLabel("str_replace_editor", { command: "view", path: "/index.ts" })).toBe("Viewing index.ts");
});

test("str_replace_editor undo_edit returns Editing filename", () => {
  expect(getToolLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" })).toBe("Editing App.jsx");
});

test("file_manager rename returns Renaming filename", () => {
  expect(getToolLabel("file_manager", { command: "rename", path: "/components/old.tsx" })).toBe("Renaming old.tsx");
});

test("file_manager delete returns Deleting filename", () => {
  expect(getToolLabel("file_manager", { command: "delete", path: "/utils/unused.ts" })).toBe("Deleting unused.ts");
});

test("unknown tool falls back to toolName", () => {
  expect(getToolLabel("some_unknown_tool", { command: "foo", path: "/bar.ts" })).toBe("some_unknown_tool");
});

// Rendering tests

test("in-progress state shows spinner and label", () => {
  const toolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/App.jsx" },
    state: "call",
  } as ToolInvocation;

  const { container } = render(<ToolInvocationBadge toolInvocation={toolInvocation} />);

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  // Spinner has animate-spin class
  const spinner = container.querySelector(".animate-spin");
  expect(spinner).not.toBeNull();
  // No green dot
  const dot = container.querySelector(".bg-emerald-500");
  expect(dot).toBeNull();
});

test("completed state shows green dot and label, no spinner", () => {
  const toolInvocation = {
    toolCallId: "2",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/App.jsx" },
    state: "result",
    result: "Success",
  } as ToolInvocation;

  const { container } = render(<ToolInvocationBadge toolInvocation={toolInvocation} />);

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  // Green dot present
  const dot = container.querySelector(".bg-emerald-500");
  expect(dot).not.toBeNull();
  // No spinner
  const spinner = container.querySelector(".animate-spin");
  expect(spinner).toBeNull();
});
