import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { getTheme, setTheme } from "./theme";

describe("theme reliability", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps separate theme controls in sync", () => {
    const { getAllByRole } = render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );
    const [first, second] = getAllByRole("button");
    if (!first || !second) throw new Error("Both theme controls must exist");
    fireEvent.click(first);
    expect(getTheme()).toBe("dark");
    fireEvent.click(second);
    expect(getTheme()).toBe("light");
    expect(localStorage.getItem("ms_theme")).toBe("light");
  });

  it("changes appearance even when saving the preference fails", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    expect(() => setTheme("dark")).not.toThrow();
    expect(getTheme()).toBe("dark");
    setTheme("light");
    expect(getTheme()).toBe("light");
  });
});
