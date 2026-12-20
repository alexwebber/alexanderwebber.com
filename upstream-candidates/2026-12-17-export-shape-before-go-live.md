A go-live that waits on a value arriving through an export needs the export's shape checked for that field
before the build: the 17 Dec CV export carried the LinkedIn address in both PDFs but not as `page.linkedin`,
an optional field, so the import, the gate and every suite passed with the home page's LinkedIn button
absent. (spec 006, 2026-12-17)
