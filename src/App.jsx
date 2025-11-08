import React, { useState, useMemo, useRef, useCallback } from "react";

function formatTimestamp(ms) {
  try { return new Date(Number(ms)).toLocaleString(); } catch { return String(ms); }
}
function extractBaseHref(url) {
  try { if (!url) return ""; const u = new URL(url); return `${u.protocol}//${u.host}/`; } catch { return ""; }
}

export default function EmailVisualizer({ initialJson = "" }) {
  const [emailJson, setEmailJson] = useState(initialJson);
  const [parsedEmail, setParsedEmail] = useState(null);
  const textareaRef = useRef();

  const handleJsonInput = (e) => setEmailJson(e.target.value);

  const parseEmail = () => {
    try {
      const data = typeof emailJson === "string" ? JSON.parse(emailJson) : emailJson;
      setParsedEmail(data);
    } catch (err) {
      alert("JSON غير صالح. تأكد إنك نسخته بشكل صحيح.");
      console.error(err);
    }
  };

  const iframeSrcDoc = useMemo(() => {
    if (!parsedEmail || !parsedEmail.html) return null;
    const baseHref = extractBaseHref(parsedEmail.downloadUrl) || extractBaseHref(parsedEmail.envelope_from);
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
${baseHref ? `<base href="${baseHref}">` : ""}
<style>html,body{margin:0;padding:0;width:100%;height:100%;box-sizing:border-box;}img{max-width:100%;height:auto;}table{max-width:100%;width:100%;}body{font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}</style>
</head><body>${parsedEmail.html}</body></html>`;
  }, [parsedEmail?.html, parsedEmail?.downloadUrl, parsedEmail?.envelope_from]);

  const openInNewTab = useCallback(() => {
    if (!iframeSrcDoc) return;
    try {
      const blob = new Blob([iframeSrcDoc], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const newWindow = window.open(url, "_blank", "noopener,noreferrer");
      if (!newWindow) window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (err) {
      const dataUrl = "data:text/html;charset=utf-8," + encodeURIComponent(iframeSrcDoc);
      const newWindow = window.open(dataUrl, "_blank", "noopener,noreferrer");
      if (!newWindow) window.location.href = dataUrl;
    }
  }, [iframeSrcDoc]);

  return (
    <div className="flex flex-col min-h-screen w-full bg-gray-50 text-gray-900 p-3">
      <header className="mb-3 w-full max-w-6xl mx-auto text-center">
        <h1 className="text-xl md:text-2xl font-semibold">Email Visualizer</h1>
        <p className="text-sm text-gray-600 mt-1">ألصق JSON من testmail.app ثم اضغط عرض — أو افتح الـ HTML في صفحة منفصلة.</p>
      </header>

      <main className="flex-1 flex flex-col md:flex-row gap-3 max-w-6xl mx-auto w-full">
        <section className="flex-none w-full md:w-96 bg-white border rounded-lg p-3 shadow-sm">
          <label className="block text-xs text-gray-600 mb-1">JSON الرسالة</label>
          <textarea
            ref={textareaRef}
            value={emailJson}
            onChange={handleJsonInput}
            placeholder="ألصق هنا JSON من testmail.app"
            className="w-full h-40 md:h-52 border rounded-md p-2 font-mono text-xs resize-vertical"
          />

          <div className="mt-2 flex gap-2">
            <button onClick={parseEmail} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-md text-sm">
              عرض الرسالة
            </button>
            <button onClick={() => { setEmailJson(""); setParsedEmail(null); textareaRef.current?.focus(); }} className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-2 rounded-md text-sm">
              مسح
            </button>
          </div>

          <div className="mt-4 text-xs text-gray-600">
            <div className="font-medium text-gray-800">معلومات الرسالة</div>
            {!parsedEmail ? (
              <div className="mt-2 text-sm text-gray-500">لم يتم تحميل رسالة بعد.</div>
            ) : (
              <div className="mt-2 space-y-2 text-sm">
                <div><span className="font-semibold">From: </span>{parsedEmail.from || parsedEmail.from_parsed?.[0]?.address || "-"}</div>
                <div><span className="font-semibold">To: </span>{parsedEmail.to || parsedEmail.to_parsed?.map(t => t.address).join(", ") || "-"}</div>
                <div><span className="font-semibold">Subject: </span>{parsedEmail.subject || "-"}</div>
                <div><span className="font-semibold">Date: </span>{parsedEmail.date ? formatTimestamp(parsedEmail.date) : parsedEmail.timestamp ? formatTimestamp(parsedEmail.timestamp) : "-"}</div>
                {parsedEmail.downloadUrl && (
                  <div><a href={parsedEmail.downloadUrl} target="_blank" rel="noopener noreferrer" className="underline text-blue-600">تنزيل .eml</a></div>
                )}
                {Array.isArray(parsedEmail.attachments) && parsedEmail.attachments.length > 0 && <div><span className="font-semibold">Attachments:</span> {parsedEmail.attachments.length} ملف</div>}
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={openInNewTab}
              disabled={!iframeSrcDoc}
              className={`flex-1 ${iframeSrcDoc ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"} px-3 py-2 rounded-md text-sm`}
            >
              افتح في صفحة جديدة
            </button>
            <button
              onClick={() => {
                if (!parsedEmail) return;
                const txt = parsedEmail.text || parsedEmail.html || "لا يوجد محتوى";
                const blob = new Blob([txt], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const nw = window.open(url, "_blank", "noopener,noreferrer");
                if (!nw) window.location.href = url;
                setTimeout(() => URL.revokeObjectURL(url), 30000);
              }}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-2 rounded-md text-sm"
            >
              فتح كـ نص
            </button>
          </div>

          <div className="mt-4 text-xs text-amber-700 bg-amber-50 p-2 rounded">
            تحذير: المحتوى خارجي — تأكد من مصدر الـ JSON قبل الفتح في تبويب جديد.
          </div>
        </section>

        <section className="flex-1 min-h-[300px] bg-white border rounded-lg overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 border-b text-sm bg-gray-50">
            <div className="text-sm text-gray-700">
              {parsedEmail ? <>عرض الرسالة: <span className="font-medium">{parsedEmail.subject || "بدون موضوع"}</span></> : "لم يتم تحميل رسالة للعرض"}
            </div>
            <div className="text-xs text-gray-500">
              {parsedEmail ? (parsedEmail.html ? "HTML preview" : "Plain text") : ""}
            </div>
          </div>

          <div className="flex-1 w-full">
            {parsedEmail ? (
              parsedEmail.html ? (
                <iframe
                  title="email-preview"
                  srcDoc={iframeSrcDoc}
                  sandbox="allow-same-origin allow-forms allow-popups"
                  className="w-full h-full border-0"
                  style={{ minHeight: 300 }}
                />
              ) : (
                <pre className="w-full h-full p-4 overflow-auto text-sm whitespace-pre-wrap">{parsedEmail.text || "لا يوجد محتوى HTML"}</pre>
              )
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400">اضغط "عرض الرسالة" لعرضها هنا</div>
            )}
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto text-xs text-gray-500 mt-3 pb-6">
        ملاحظة: زر "افتح في صفحة جديدة" يفتح تبويبًا يحتوي الـ HTML كامل — ستراه بحجم الصفحة كاملة.
      </footer>
    </div>
  );
}
