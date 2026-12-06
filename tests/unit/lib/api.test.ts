import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ApiRequestError,
  createApplication,
  getApiBaseUrl,
  getApiErrorMessage,
  getApplicationProgramIds,
  getProfessorPapers,
  getProfessors,
  getSavedProgramIds,
  loginUser,
  logoutUser,
  registerUser,
  saveProgram,
  searchPrograms,
  searchUniversities,
  unsaveProgram,
  updateApplicationStatementUrl,
  updateCurrentUserProfile,
} from "@/lib/api";

// Builds a fake fetch Response. Pass body = undefined for an empty body.
function reply(status: number, body?: unknown): Response {
  // 204 No Content is not allowed to have a body at all.
  const text = body === undefined ? (status === 204 ? null : "") : JSON.stringify(body);
  return new Response(text, { status, headers: { "Content-Type": "application/json" } });
}

// Replaces fetch with a mock that returns the given responses in order.
function mockFetch(...responses: (Response | Error)[]) {
  const fetchMock = vi.fn();
  for (const r of responses) {
    if (r instanceof Error) fetchMock.mockRejectedValueOnce(r);
    else fetchMock.mockResolvedValueOnce(r);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const offline = new TypeError("Failed to fetch");

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getApiBaseUrl", () => {
  it("uses API_URL and makes sure it ends with /api once", () => {
    vi.stubEnv("API_URL", "https://backend.example.com/");
    expect(getApiBaseUrl()).toBe("https://backend.example.com/api");

    vi.stubEnv("API_URL", "https://backend.example.com/api//");
    expect(getApiBaseUrl()).toBe("https://backend.example.com/api");
  });

  it("falls back to localhost in development", () => {
    vi.stubEnv("API_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(getApiBaseUrl()).toBe("http://localhost:8000/api");
  });

  it("falls back to the deployed backend in production", () => {
    vi.stubEnv("API_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(getApiBaseUrl()).toBe("https://gradvision-backend.fastapicloud.dev/api");
  });
});

describe("getApiErrorMessage", () => {
  it("uses the backend's error text when there is one", () => {
    expect(getApiErrorMessage({ success: false, error: "Wrong password" })).toBe("Wrong password");
  });

  it("uses the fallback otherwise", () => {
    expect(getApiErrorMessage({ success: false, error: "  " }, "Fallback")).toBe("Fallback");
    expect(getApiErrorMessage("oops")).toBe("Something went wrong. Please try again.");
  });
});

describe("loginUser", () => {
  it("sends email and password to the login route", async () => {
    const fetchMock = mockFetch(reply(200, { success: true }));

    await loginUser({ email: "lika@sdsu.edu", password: "secret" });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ email: "lika@sdsu.edu", password: "secret" });
  });

  it("is fine with an OK response that has no body", async () => {
    mockFetch(reply(200));
    await expect(loginUser({ email: "a", password: "b" })).resolves.toBeUndefined();
  });

  it("shows the backend's error for wrong login", async () => {
    mockFetch(reply(401, { success: false, error: "Invalid email or password." }));
    await expect(loginUser({ email: "a", password: "b" })).rejects.toThrow("Invalid email or password.");
  });

  it("shows a general error for a broken response", async () => {
    mockFetch(reply(500));
    await expect(loginUser({ email: "a", password: "b" })).rejects.toThrow("Something went wrong");
  });

  it("explains when the server can't be reached", async () => {
    mockFetch(offline);
    await expect(loginUser({ email: "a", password: "b" })).rejects.toThrow("Unable to reach the server");
  });
});

describe("logoutUser", () => {
  it("calls the logout route", async () => {
    const fetchMock = mockFetch(reply(200, { success: true }));
    await logoutUser();
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", expect.objectContaining({ method: "POST" }));
  });

  it("is fine with an empty OK response", async () => {
    mockFetch(reply(204));
    await expect(logoutUser()).resolves.toBeUndefined();
  });

  it("throws when logout fails", async () => {
    mockFetch(reply(500));
    await expect(logoutUser()).rejects.toThrow("Unable to sign out");

    mockFetch(reply(400, { success: false, error: "No session" }));
    await expect(logoutUser()).rejects.toThrow("No session");

    mockFetch(offline);
    await expect(logoutUser()).rejects.toThrow("Check your connection");
  });
});

describe("registerUser", () => {
  const newUser = { first_name: "Lika", last_name: "S", email: "l@sdsu.edu", password: "longpassword" };

  it("succeeds on 201 Created", async () => {
    mockFetch(reply(201, { user_id: 1 }));
    await expect(registerUser(newUser)).resolves.toBeUndefined();
  });

  it("shows the backend's message and keeps the status code", async () => {
    mockFetch(reply(400, { success: false, error: "Email already registered." }));

    const error = await registerUser(newUser).catch((e) => e);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error.message).toBe("Email already registered.");
    expect(error.status).toBe(400);
  });

  it("uses a general message when the body is not JSON", async () => {
    mockFetch(new Response("Bad Gateway", { status: 502 }));
    await expect(registerUser(newUser)).rejects.toThrow("Something went wrong");
  });

  it("explains when the server can't be reached", async () => {
    mockFetch(offline);
    await expect(registerUser(newUser)).rejects.toThrow("Unable to reach the server");
  });
});

describe("profile and statement updates", () => {
  it("sends a PATCH to /api/users/me", async () => {
    const fetchMock = mockFetch(reply(200, { success: true }));
    await updateCurrentUserProfile({ first_name: "Lika" });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/users/me");
    expect(options.method).toBe("PATCH");
    expect(JSON.parse(options.body)).toEqual({ first_name: "Lika" });
  });

  it("sends the statement link for one application", async () => {
    const fetchMock = mockFetch(reply(200));
    await updateApplicationStatementUrl(7, null);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/applications/7");
    expect(JSON.parse(options.body)).toEqual({ statement_url: null });
  });

  it("throws with the status code when the update fails", async () => {
    mockFetch(reply(403, { success: false, error: "Not allowed" }));
    await expect(updateCurrentUserProfile({})).rejects.toMatchObject({ message: "Not allowed", status: 403 });

    mockFetch(reply(500));
    await expect(updateCurrentUserProfile({})).rejects.toMatchObject({ status: 500 });

    mockFetch(offline);
    await expect(updateCurrentUserProfile({})).rejects.toThrow("Unable to reach the server");
  });
});

describe("search", () => {
  it("builds the program search query from the filters", async () => {
    const fetchMock = mockFetch(reply(200, []));

    await searchPrograms({ search: "robotics", location: ["CA", "NY"], degreeType: ["PhD"] });

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/auth/search/programs?search=robotics&location=CA&location=NY&degree_type=PhD",
    );
  });

  it("returns the programs from the backend", async () => {
    mockFetch(reply(200, [{ program_id: 1 }]));
    await expect(searchPrograms({})).resolves.toEqual([{ program_id: 1 }]);
  });

  it("throws when program search fails", async () => {
    mockFetch(reply(500));
    await expect(searchPrograms({})).rejects.toThrow("Unable to search programs.");
  });

  it("builds the university search query", async () => {
    vi.stubEnv("API_URL", "http://backend/api");
    const fetchMock = mockFetch(reply(200, []));

    await searchUniversities({ search: "SDSU", location: "CA", programFields: ["CS", "EE"] });

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://backend/api/search/universities?search=SDSU&location=CA&program_fields=CS&program_fields=EE&limit=50&offset=0",
    );
  });

  it("throws when university search fails", async () => {
    mockFetch(reply(500));
    await expect(searchUniversities({})).rejects.toThrow("Unable to search universities.");
  });

  it("loads professors and their papers", async () => {
    vi.stubEnv("API_URL", "http://backend/api");
    const fetchMock = mockFetch(reply(200, [{ professor_id: 3 }]), reply(200, [{ paper_id: 9 }]));

    await expect(getProfessors(5)).resolves.toEqual([{ professor_id: 3 }]);
    await expect(getProfessorPapers(3)).resolves.toEqual([{ paper_id: 9 }]);

    expect(fetchMock.mock.calls[0][0]).toBe("http://backend/api/search/professors?university_id=5");
    expect(fetchMock.mock.calls[1][0]).toBe("http://backend/api/professors/3/papers");
  });

  it("throws when professors or papers fail to load", async () => {
    mockFetch(reply(500), reply(500));
    await expect(getProfessors(1)).rejects.toThrow("Unable to load professors.");
    await expect(getProfessorPapers(1)).rejects.toThrow("Unable to load papers.");
  });
});

describe("saved programs and applications", () => {
  it("returns just the program ids", async () => {
    mockFetch(reply(200, [{ program_id: 1 }, { program_id: 4 }]), reply(200, [{ program_id: 2 }]));

    await expect(getSavedProgramIds()).resolves.toEqual([1, 4]);
    await expect(getApplicationProgramIds()).resolves.toEqual([2]);
  });

  it("throws when the lists fail to load", async () => {
    mockFetch(reply(500), reply(500));
    await expect(getSavedProgramIds()).rejects.toThrow("Unable to load saved programs.");
    await expect(getApplicationProgramIds()).rejects.toThrow("Unable to load applications.");
  });

  it("saves, unsaves and starts an application", async () => {
    const fetchMock = mockFetch(reply(201), reply(204), reply(201));

    await saveProgram(3);
    await unsaveProgram(3);
    await createApplication(3);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/saved-programs");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ program_id: 3 });
    expect(fetchMock.mock.calls[1]).toEqual(["/api/saved-programs/3", expect.objectContaining({ method: "DELETE" })]);
    expect(fetchMock.mock.calls[2][0]).toBe("/api/applications");
  });

  it("uses the backend's 'detail' or 'error' text in the error", async () => {
    mockFetch(reply(409, { detail: "Program already saved" }));
    await expect(saveProgram(3)).rejects.toThrow("Program already saved (HTTP 409, program 3)");

    mockFetch(reply(400, { error: "Bad program" }));
    await expect(createApplication(3)).rejects.toThrow("Bad program (HTTP 400, program 3)");

    mockFetch(reply(500));
    await expect(unsaveProgram(3)).rejects.toThrow("Unable to remove saved program. (HTTP 500, program 3)");
  });

  it("has a default message for each action", async () => {
    mockFetch(reply(500), reply(500));
    await expect(saveProgram(1)).rejects.toThrow("Unable to save program.");
    await expect(createApplication(1)).rejects.toThrow("Unable to start application.");
  });
});
