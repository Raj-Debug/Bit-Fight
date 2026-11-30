const LANGUAGE_IDS = { cpp: 54, javascript: 63, python: 71 };

function toBase64(value) {
  return Buffer.from(String(value ?? ""), "utf8").toString("base64");
}

function fromBase64(value) {
  if (!value) return value ?? null;
  return Buffer.from(value, "base64").toString("utf8");
}

async function runTestCase({ sourceCode, languageId, stdin, expectedOutput, timeLimit, memoryLimit }) {
  const response = await fetch(
    `${process.env.JUDGE0_URL}/submissions?base64_encoded=true&wait=true`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source_code: toBase64(sourceCode),
        language_id: languageId,
        stdin: toBase64(stdin),
        expected_output: toBase64(expectedOutput),
        cpu_time_limit: timeLimit,
        memory_limit: memoryLimit * 1024,
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`HTTP error! status: ${response.status} - ${errorBody}`);
  }

  const data = await response.json();
  return {
    ...data,
    stdout: fromBase64(data.stdout),
    stderr: fromBase64(data.stderr),
    compile_output: fromBase64(data.compile_output),
    message: fromBase64(data.message),
  };
}

export { LANGUAGE_IDS, runTestCase };
