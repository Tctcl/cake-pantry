# Plan

A strictly read-only agent. It reads files, searches the code and lists
directories, then writes a plan you can hand to **Build**.

It has no tool that writes, executes or changes state: no edit, no shell, no
network. That makes it safe to point at unfamiliar code.
