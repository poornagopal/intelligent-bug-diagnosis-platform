"""
Log Analysis Agent
-------------------
Parses a raw stack trace / error log and extracts structured signal:
exception type, the file/line/function where it failed, and a one-line
plain-English summary. Supports the three stack trace formats a student
or small team is most likely to see: Python tracebacks, JavaScript/Node
stack traces, and Java stack traces. Falls back gracefully to "unknown"
fields plus the raw first line when the format isn't recognized, rather
than raising an error.
"""
import re
from dataclasses import dataclass
from typing import Optional


@dataclass
class LogAnalysisResult:
    exception_type: Optional[str]
    failure_file: Optional[str]
    failure_line: Optional[str]
    failure_function: Optional[str]
    summary: str


# Python: "File "app/module.py", line 42, in handler"
PY_FRAME_RE = re.compile(r'File "([^"]+)", line (\d+), in (\S+)')
PY_EXC_RE = re.compile(r"^([\w.]+(?:Error|Exception|Warning))\s*:?\s*(.*)$", re.MULTILINE)

# JS/Node: "at functionName (file.js:12:5)" or "at file.js:12:5"
JS_FRAME_RE = re.compile(r"at\s+(?:(\S+)\s+\()?([^\s():]+\.(?:js|jsx|ts|tsx)):(\d+):\d+\)?")
JS_EXC_RE = re.compile(r"^(\w+(?:Error|Exception)):\s*(.*)$", re.MULTILINE)

# Java: "at com.example.Class.method(File.java:42)"
JAVA_FRAME_RE = re.compile(r"at\s+([\w.$]+)\(([\w.]+):(\d+)\)")
JAVA_EXC_RE = re.compile(r"^([\w.]+(?:Exception|Error))(?::\s*(.*))?$", re.MULTILINE)


class LogAnalysisAgent:
    name = "Log Analysis Agent"

    def run(self, stack_trace: Optional[str]) -> LogAnalysisResult:
        if not stack_trace or not stack_trace.strip():
            return LogAnalysisResult(
                exception_type=None,
                failure_file=None,
                failure_line=None,
                failure_function=None,
                summary="No stack trace was provided with this bug report.",
            )

        trace = stack_trace.strip()

        # Try Python first
        py_frames = PY_FRAME_RE.findall(trace)
        py_exc = PY_EXC_RE.search(trace)
        if py_frames:
            file_, line, func = py_frames[-1]  # innermost/last frame is usually most relevant
            exc_type = py_exc.group(1) if py_exc else "UnknownError"
            exc_msg = py_exc.group(2).strip() if py_exc and py_exc.group(2) else ""
            summary = f"{exc_type} raised in {func}() at {file_}:{line}."
            if exc_msg:
                summary += f" Message: {exc_msg[:160]}"
            return LogAnalysisResult(exc_type, file_, line, func, summary)

        # Then JS/Node
        js_frames = JS_FRAME_RE.findall(trace)
        js_exc = JS_EXC_RE.search(trace)
        if js_frames:
            func, file_, line = js_frames[0]
            exc_type = js_exc.group(1) if js_exc else "Error"
            exc_msg = js_exc.group(2).strip() if js_exc and js_exc.group(2) else ""
            summary = f"{exc_type} thrown{f' in {func}()' if func else ''} at {file_}:{line}."
            if exc_msg:
                summary += f" Message: {exc_msg[:160]}"
            return LogAnalysisResult(exc_type, file_, line, func or None, summary)

        # Then Java
        java_frames = JAVA_FRAME_RE.findall(trace)
        java_exc = JAVA_EXC_RE.search(trace)
        if java_frames:
            func, file_, line = java_frames[0]
            exc_type = java_exc.group(1) if java_exc else "Exception"
            exc_msg = java_exc.group(2).strip() if java_exc and java_exc.group(2) else ""
            summary = f"{exc_type} at {func}({file_}:{line})."
            if exc_msg:
                summary += f" Message: {exc_msg[:160]}"
            return LogAnalysisResult(exc_type, file_, line, func, summary)

        # Unrecognized format — still extract something useful
        first_line = trace.splitlines()[0][:200]
        generic_exc = re.search(r"([\w.]+(?:Error|Exception))", trace)
        return LogAnalysisResult(
            exception_type=generic_exc.group(1) if generic_exc else None,
            failure_file=None,
            failure_line=None,
            failure_function=None,
            summary=f"Could not fully parse this log format. First line: \"{first_line}\"",
        )
