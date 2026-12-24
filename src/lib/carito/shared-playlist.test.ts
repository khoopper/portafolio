import { describe, expect, it } from "vitest";
import { isShareCode, openInCarito, toSharedPlaylist } from "./shared-playlist";

describe("shared playlists", () => {
  it("only accepts the codes the server makes", () => {
    expect(isShareCode("-HXwAfCvVyg5")).toBe(true);
    for (const bad of ["", "short", "-HXwAfCvVyg5x", "../../secret", "aaaa aaaa aa"]) expect(isShareCode(bad)).toBe(false);
  });

  it("shows the name and who sends it, and nothing else", () => {
    expect(toSharedPlaylist({ name: " Eléctronica ", from: "Khøpper", songs: [{ title: "x" }] })).toEqual({ name: "Eléctronica", from: "Khøpper" });
    expect(toSharedPlaylist({ name: "Gym" })).toEqual({ name: "Gym", from: null });
    for (const bad of [null, "x", {}, { name: " " }]) expect(toSharedPlaylist(bad)).toBeNull();
  });

  it("opens the app where there is one", () => {
    expect(openInCarito("-HXwAfCvVyg5", "Mozilla/5.0 (Linux; Android 15)")).toContain("package=com.audiocore.hifi");
    expect(openInCarito("-HXwAfCvVyg5", "Mozilla/5.0 (Windows NT 10.0)")).toBe("carito://p/-HXwAfCvVyg5");
    expect(openInCarito("-HXwAfCvVyg5", "Mozilla/5.0 (iPhone)")).toBeNull();
  });
});
