import { describe, test, expect, vi, beforeEach } from "vitest";
import { buildFileManagerTool } from "@/lib/tools/file-manager";

vi.mock("ai", () => ({
  tool: (config: any) => config,
}));

const mockFileSystem = {
  rename: vi.fn(),
  deleteFile: vi.fn(),
};

describe("buildFileManagerTool", () => {
  const toolConfig = buildFileManagerTool(mockFileSystem as any);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("rename command", () => {
    test("renames a file successfully", async () => {
      mockFileSystem.rename.mockReturnValue(true);
      const result = await toolConfig.execute({
        command: "rename",
        path: "/old.jsx",
        new_path: "/new.jsx",
      });
      expect(mockFileSystem.rename).toHaveBeenCalledWith("/old.jsx", "/new.jsx");
      expect(result).toEqual({
        success: true,
        message: "Successfully renamed /old.jsx to /new.jsx",
      });
    });

    test("returns error when file rename fails", async () => {
      mockFileSystem.rename.mockReturnValue(false);
      const result = await toolConfig.execute({
        command: "rename",
        path: "/old.jsx",
        new_path: "/new.jsx",
      });
      expect(result).toEqual({
        success: false,
        error: "Failed to rename /old.jsx to /new.jsx",
      });
    });

    test("returns error when new_path is missing", async () => {
      const result = await toolConfig.execute({
        command: "rename",
        path: "/old.jsx",
      });
      expect(result).toEqual({
        success: false,
        error: "new_path is required for rename command",
      });
      expect(mockFileSystem.rename).not.toHaveBeenCalled();
    });

    test("renames a directory", async () => {
      mockFileSystem.rename.mockReturnValue(true);
      const result = await toolConfig.execute({
        command: "rename",
        path: "/components",
        new_path: "/src/components",
      });
      expect(mockFileSystem.rename).toHaveBeenCalledWith(
        "/components",
        "/src/components"
      );
      expect(result).toEqual({
        success: true,
        message: "Successfully renamed /components to /src/components",
      });
    });
  });

  describe("delete command", () => {
    test("deletes a file successfully", async () => {
      mockFileSystem.deleteFile.mockReturnValue(true);
      const result = await toolConfig.execute({
        command: "delete",
        path: "/App.jsx",
      });
      expect(mockFileSystem.deleteFile).toHaveBeenCalledWith("/App.jsx");
      expect(result).toEqual({
        success: true,
        message: "Successfully deleted /App.jsx",
      });
    });

    test("returns error when file deletion fails", async () => {
      mockFileSystem.deleteFile.mockReturnValue(false);
      const result = await toolConfig.execute({
        command: "delete",
        path: "/nonexistent.jsx",
      });
      expect(result).toEqual({
        success: false,
        error: "Failed to delete /nonexistent.jsx",
      });
    });

    test("deletes nested file paths", async () => {
      mockFileSystem.deleteFile.mockReturnValue(true);
      await toolConfig.execute({
        command: "delete",
        path: "/src/components/OldButton.jsx",
      });
      expect(mockFileSystem.deleteFile).toHaveBeenCalledWith(
        "/src/components/OldButton.jsx"
      );
    });
  });
});
