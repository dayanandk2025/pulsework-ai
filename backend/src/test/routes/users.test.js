import express from "express";
import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import usersRouter from "../../routes/users.js";

const app = express();
app.use(express.json());
app.use("/api/users", usersRouter);

let server;
let usersUrl;
let testUserCounter = 0;

const createUser = async () => {
  testUserCounter += 1;
  const user = {
    username: `test-user-${testUserCounter}`,
    email: `test-user-${testUserCounter}@example.com`,
    phonenumber: "5551234567",
  };
  const response = await fetch(usersUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  const users = await response.json();

  expect(response.status).toBe(201);
  return users.find((item) => item.username === user.username);
};

describe("users routes", () => {
  beforeAll(async () => {
    server = app.listen(0);
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    usersUrl = `http://127.0.0.1:${server.address().port}/api/users`;
  });

  afterAll(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  test("lists users", async () => {
    const response = await fetch(usersUrl);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 1, username: "Meera Nair" }),
        expect.objectContaining({ id: 2, username: "Rohan Verma" }),
        expect.objectContaining({ id: 3, username: "Divya Menon" }),
      ])
    );
  });

  test("gets a user by ID", async () => {
    const response = await fetch(`${usersUrl}/1`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      id: 1,
      username: "Meera Nair",
      email: "meera.nair@tasknest.io",
    });
  });

  test("returns 404 when getting a missing user", async () => {
    const response = await fetch(`${usersUrl}/999999`);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ message: "User not found" });
  });

  test("creates a user", async () => {
    const username = `test-user-${++testUserCounter}`;
    const user = {
      username,
      email: `${username}@example.com`,
      phonenumber: "5551234567",
    };
    const response = await fetch(usersUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    const users = await response.json();

    expect(response.status).toBe(201);
    expect(users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: expect.any(Number), ...user }),
      ])
    );
  });

  test("requires all fields when creating a user", async () => {
    const response = await fetch(usersUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "missing-fields" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      message: "Username, email, and phone number are required",
    });
  });

  test("updates an existing user", async () => {
    const user = await createUser();
    const response = await fetch(`${usersUrl}/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "updated-test-user" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      message: "User updated successfully",
      Updateduser: { id: user.id, username: "updated-test-user" },
    });
  });

  test("returns 404 when updating a missing user", async () => {
    const response = await fetch(`${usersUrl}/999999`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "missing-user" }),
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ message: "User not found" });
  });

  test("deletes an existing user", async () => {
    const user = await createUser();
    const response = await fetch(`${usersUrl}/${user.id}`, { method: "DELETE" });

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.message).toBe("User deleted successfully");
    expect(result.users).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: user.id })])
    );
  });

  test("returns 404 when deleting a missing user", async () => {
    const response = await fetch(`${usersUrl}/999999`, { method: "DELETE" });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ message: "User not found" });
  });
});
