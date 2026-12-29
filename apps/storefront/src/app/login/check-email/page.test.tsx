import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { voice } from "@/lib/wardrobe/voice";
import CheckEmailPage from "./page";

afterEach(() => vi.unstubAllEnvs());

// While they are closed, an address without an account gets no email.
it.each([["reviewed-adult-terms-v1", true], ["paused", false]])("with accounts %s, saying a letter is on its way is %s", (mode, said) => {
  vi.stubEnv("ACCOUNT_ADMISSION_MODE", mode);
  expect(renderToStaticMarkup(<CheckEmailPage />).includes(voice("standard", "login.checkEmail"))).toBe(said);
});
