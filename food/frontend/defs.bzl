load("@aspect_rules_swc//swc:defs.bzl", "swc")
load("@bazel_skylib//lib:partial.bzl", "partial")

ASSET_PATTERNS = [
    "**/*.svg",
    "**/*.css",
]

SRC_PATTERNS = [
    "**/*.tsx",
    "**/*.ts",
]

TEST_PATTERNS = [
    "**/*.test.tsx",
    "**/*.test.ts",
    "**/*.spec.tsx",
    "**/*.spec.ts",
]

TRANSPILER = partial.make(
    swc,
    swcrc = "//food/frontend:.swcrc",
)
