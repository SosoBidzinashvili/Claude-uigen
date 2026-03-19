import { describe, test, expect, vi, beforeEach } from "vitest";
import { buildStrReplaceTool } from "@/lib/tools/str-replace";

const mockFileSystem = {
  viewFile: vi.fn(),
  createFileWithParents: vi.fn(),
  replaceInFile: vi.fn(),
  insertInFile: vi.fn(),
};

describe("buildStrReplaceTool", () => {
  const tool = buildStrReplaceTool(mockFileSystem as any);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("has correct id", () => {
    expect(tool.id).toBe("str_replace_editor");
  });

  describe("view command", () => {
    test("calls viewFile with path and no range", async () => {
      mockFileSystem.viewFile.mockReturnValue("file content");
      const result = await tool.execute({ command: "view", path: "/App.jsx" });
      expect(mockFileSystem.viewFile).toHaveBeenCalledWith("/App.jsx", undefined);
      expect(result).toBe("file content");
    });

    test("calls viewFile with view_range when provided", async () => {
      mockFileSystem.viewFile.mockReturnValue("lines 1-5");
      const result = await tool.execute({
        command: "view",
        path: "/App.jsx",
        view_range: [1, 5],
      });
      expect(mockFileSystem.viewFile).toHaveBeenCalledWith("/App.jsx", [1, 5]);
      expect(result).toBe("lines 1-5");
    });

    test("returns whatever viewFile returns", async () => {
      mockFileSystem.viewFile.mockReturnValue(null);
      const result = await tool.execute({ command: "view", path: "/missing.jsx" });
      expect(result).toBeNull();
    });
  });

  describe("create command", () => {
    test("calls createFileWithParents with path and content", async () => {
      mockFileSystem.createFileWithParents.mockReturnValue("created /App.jsx");
      const result = await tool.execute({
        command: "create",
        path: "/App.jsx",
        file_text: "export default function App() {}",
      });
      expect(mockFileSystem.createFileWithParents).toHaveBeenCalledWith(
        "/App.jsx",
        "export default function App() {}"
      );
      expect(result).toBe("created /App.jsx");
    });

    test("defaults file_text to empty string when not provided", async () => {
      await tool.execute({ command: "create", path: "/empty.jsx" });
      expect(mockFileSystem.createFileWithParents).toHaveBeenCalledWith(
        "/empty.jsx",
        ""
      );
    });

    test("creates nested file paths", async () => {
      await tool.execute({
        command: "create",
        path: "/src/components/Button.jsx",
        file_text: "const Button = () => <button />;",
      });
      expect(mockFileSystem.createFileWithParents).toHaveBeenCalledWith(
        "/src/components/Button.jsx",
        "const Button = () => <button />;"
      );
    });
  });

  describe("str_replace command", () => {
    test("calls replaceInFile with path, old_str, new_str", async () => {
      mockFileSystem.replaceInFile.mockReturnValue("replaced");
      const result = await tool.execute({
        command: "str_replace",
        path: "/App.jsx",
        old_str: "oldText",
        new_str: "newText",
      });
      expect(mockFileSystem.replaceInFile).toHaveBeenCalledWith(
        "/App.jsx",
        "oldText",
        "newText"
      );
      expect(result).toBe("replaced");
    });

    test("defaults old_str to empty string when not provided", async () => {
      await tool.execute({
        command: "str_replace",
        path: "/App.jsx",
        new_str: "newText",
      });
      expect(mockFileSystem.replaceInFile).toHaveBeenCalledWith(
        "/App.jsx",
        "",
        "newText"
      );
    });

    test("defaults new_str to empty string when not provided", async () => {
      await tool.execute({
        command: "str_replace",
        path: "/App.jsx",
        old_str: "oldText",
      });
      expect(mockFileSystem.replaceInFile).toHaveBeenCalledWith(
        "/App.jsx",
        "oldText",
        ""
      );
    });
  });

  describe("insert command", () => {
    test("calls insertInFile with path, line, and text", async () => {
      mockFileSystem.insertInFile.mockReturnValue("inserted");
      const result = await tool.execute({
        command: "insert",
        path: "/App.jsx",
        insert_line: 3,
        new_str: "const x = 1;",
      });
      expect(mockFileSystem.insertInFile).toHaveBeenCalledWith(
        "/App.jsx",
        3,
        "const x = 1;"
      );
      expect(result).toBe("inserted");
    });

    test("defaults insert_line to 0 when not provided", async () => {
      await tool.execute({
        command: "insert",
        path: "/App.jsx",
        new_str: "first line",
      });
      expect(mockFileSystem.insertInFile).toHaveBeenCalledWith(
        "/App.jsx",
        0,
        "first line"
      );
    });

    test("defaults new_str to empty string when not provided", async () => {
      await tool.execute({ command: "insert", path: "/App.jsx", insert_line: 1 });
      expect(mockFileSystem.insertInFile).toHaveBeenCalledWith("/App.jsx", 1, "");
    });
  });

  describe("undo_edit command", () => {
    test("returns error message", async () => {
      const result = await tool.execute({ command: "undo_edit", path: "/App.jsx" });
      expect(result).toContain("not supported");
      expect(result).toContain("str_replace");
    });

    test("does not call any fileSystem methods", async () => {
      await tool.execute({ command: "undo_edit", path: "/App.jsx" });
      expect(mockFileSystem.viewFile).not.toHaveBeenCalled();
      expect(mockFileSystem.createFileWithParents).not.toHaveBeenCalled();
      expect(mockFileSystem.replaceInFile).not.toHaveBeenCalled();
      expect(mockFileSystem.insertInFile).not.toHaveBeenCalled();
    });
  });
});
