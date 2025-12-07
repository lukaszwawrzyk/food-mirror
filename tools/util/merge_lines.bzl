def _merge_lines_impl(ctx):
    output_file = ctx.actions.declare_file(ctx.label.name + ".txt")

    input_files = [f.path for f in ctx.files.srcs]

    shell_command = "cat " + " ".join(input_files) + " > " + output_file.path + " | sort"

    # Use ctx.actions.run_shell instead of run
    ctx.actions.run_shell(
        inputs = ctx.files.srcs,
        outputs = [output_file],
        command = shell_command,
    )

    return DefaultInfo(files = depset([output_file]))

merge_lines = rule(
    implementation = _merge_lines_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = True),
    },
)
