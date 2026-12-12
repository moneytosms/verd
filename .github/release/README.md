# Verd 1.0 launch gate

PR #76 exercises the full packaging and install check without publishing.
The only publication event is creation by moneytosms of the branch
`release/v1.0.0` at the exact merged PR #76 commit, while it is still the
tip of main. Do not create the tag manually as well. The normal tag workflow
remains the release path for later versions.

Each job builds at the event SHA. The CLI filenames and version flags match
the regular GoReleaser configuration. Desktop and Companion are unsigned
previews. The verifier checks all eight archives and installs the Linux CLI
into a temporary directory, redirecting only the installer's two downloads
to those archives. The publication job downloads the verified artifact,
checks its hashes again and creates the release with attachments.

After a failed build, rerun the failed jobs on the same event. If publication
failed, inspect the tag and draft before any retry. An existing tag or draft
blocks another publication. Never delete a draft or move a tag automatically.
Verify the published assets and checksums before announcing.
