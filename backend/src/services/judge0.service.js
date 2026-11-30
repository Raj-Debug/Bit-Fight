const LANGUAGE_IDS={cpp: 54,javascript: 63,python: 71};

async function runTestCase({sourceCode, languageId, stdin, expectedOutput, timeLimit, memoryLimit })
{
   const response = await fetch(
  `${process.env.JUDGE0_URL}/submissions?base64_encoded=false&wait=true`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      source_code: sourceCode,
      language_id: languageId,
      stdin,
      expected_output: expectedOutput,
      cpu_time_limit: timeLimit,
      memory_limit: memoryLimit * 1024,
    }),
  }
);
   if (!response.ok) {
  const errorBody = await response.text();
  throw new Error(`HTTP error! status: ${response.status} - ${errorBody}`);
}
    return await response.json();

}

export { LANGUAGE_IDS, runTestCase };