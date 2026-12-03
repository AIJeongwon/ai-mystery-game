// HTTP 도우미 — JSON 응답 보내기, 요청 본문 읽기
export function send(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(data),
    "Cache-Control": "no-store",
  });
  res.end(data);
}

// 요청 본문을 글자 그대로 읽는다. 상한을 넘으면 413 오류로 끊는다.
export function readText(req, limit = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error("payload too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

export async function readBody(req, limit = 512 * 1024) {
  const text = await readText(req, limit);
  try {
    return JSON.parse(text || "{}");
  } catch {
    throw Object.assign(new Error("invalid json"), { status: 400 });
  }
}
