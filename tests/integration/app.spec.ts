import { expect, test, type Page } from "@playwright/test";

// This test uses the real frontend and the real backend together.
// Nothing is faked: every click goes through the Next.js API routes to FastAPI and the database.
// It checks that a new user can sign up, log in, finish onboarding, use the dashboard,
// search programs, and log out.

// A new email each run, so the test can run again without "email already used".
const user = {
  firstName: "Test",
  lastName: "Student",
  email: `test-${Date.now()}@gradvision-testing.com`,
  password: "TestPassword123!",
};

test.describe.configure({ mode: "serial" });

async function logIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Wait until the login cookie is set and the app has moved off the login page.
  await expect(page).not.toHaveURL(/\/login/);
}

test("a new user can sign up", async ({ page }) => {
  await page.goto("/signup");

  await page.getByLabel("First name").fill(user.firstName);
  await page.getByLabel("Last name").fill(user.lastName);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();

  // The backend saved the user, so the app sends us to log in.
  await expect(page).toHaveURL(/\/login\?registered=1/);
  await expect(page.getByText("Account created. Please sign in.")).toBeVisible();
});

test("the user can log in and finish onboarding", async ({ page }) => {
  await logIn(page);
  await expect(page).toHaveURL(/\/onboarding/);

  // Step 1: about you
  // Both fields are dropdowns: type to search, then pick an option from the list.
  await page.getByLabel("Current university").fill("San Diego State");
  await page.getByRole("option", { name: /San Diego State University/ }).first().click();
  await page.getByLabel("Current major").fill("Computer Eng");
  await page.getByRole("option", { name: "Computer Engineering", exact: true }).click();
  await page.getByLabel("Expected graduation year").fill(String(new Date().getFullYear() + 1));
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2: interests
  await page.getByLabel("Computer Science").check();
  await page.getByLabel("PhD").check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 3: goals
  await page.getByLabel("Funding").check();
  await page.getByLabel("Academic or career goals").fill("Do research in robotics.");
  await page.getByRole("button", { name: "Build my GradVision" }).click();

  // The profile was saved, and the dashboard shows the name from the backend.
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: `Welcome back, ${user.firstName}` })).toBeVisible();
});

test("a task added on the dashboard is saved in the backend", async ({ page }) => {
  await logIn(page);
  await page.goto("/dashboard");

  const taskTitle = `Email professor ${Date.now()}`;
  await page.getByRole("button", { name: "+ Add task" }).click();
  await page.getByLabel("Task", { exact: true }).fill(taskTitle);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(taskTitle)).toBeVisible();

  // Reload the page. If the task is still there, it came back from the database.
  await page.reload();
  await expect(page.getByText(taskTitle)).toBeVisible();

  // Check it off, reload, and make sure it stays checked.
  // Wait for the save to finish before reloading.
  const saved = page.waitForResponse((r) => r.url().includes("/api/tasks/") && r.request().method() === "PATCH");
  await page.getByRole("checkbox", { name: taskTitle }).check();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: taskTitle })).toBeChecked();
});

test("explore shows programs from the backend and saving one shows it on the dashboard", async ({ page }) => {
  await logIn(page);
  await page.goto("/explore");

  // The program list comes from the backend's search API.
  const firstProgram = page.locator("article").first();
  await expect(firstProgram).toBeVisible();
  await expect(firstProgram.getByText(/% Match|Match unavailable/)).toBeVisible();

  const programName = (await firstProgram.locator("h3, h2").first().innerText()).trim();
  await firstProgram.getByRole("button", { name: "Save program" }).click();
  await expect(firstProgram.getByRole("button", { name: "Remove saved program" })).toBeVisible();

  // The saved program now shows up on the dashboard.
  await page.goto("/dashboard");
  await expect(page.getByText("Saved programs")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Saved research" })).toBeVisible();
  await expect(page.getByText(programName).first()).toBeVisible();
});

test("the user can log out, and the dashboard is then protected", async ({ page }) => {
  await logIn(page);
  await page.goto("/dashboard");

  // Log out is inside the Settings menu in the sidebar.
  await page.getByRole("button", { name: "Settings" }).filter({ visible: true }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).not.toHaveURL(/\/dashboard/);

  // Without a login, the dashboard sends you back to the login page.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("a wrong password is rejected by the backend", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
