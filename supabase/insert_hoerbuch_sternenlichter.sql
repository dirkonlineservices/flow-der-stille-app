-- Free children's audiobook "Der kleine Hüter der zwölf Sternenlichter" (added 2026-12-04)
-- Run only after the MP3 is in R2 bucket fds-audio at hoerbucher/Der-kleine-Hueter-der-zwoelf-Sternenlichter.mp3
insert into produkte (id, titel, beschreibung, kategorie, audio_path, preis, waehrung, dauer, highlights, audio_hinweis, play_store_id, hoerprobe_url, is_active)
values (
  'hoerbuch_sternenlichter',
  'Der kleine Hüter der zwölf Sternenlichter',
  E'Eine Geschichte aus den Rauhnächten für Kinder von 5 bis 11 Jahren.\nAm Abend nach dem Weihnachtsfest klopft ein kleiner Schneefunke an Lios Fenster. Das erste der zwölf Sternenlichter am Himmel ist ganz schwach geworden, und gemeinsam gehen die beiden in den stillen Winterwald, um es wieder zum Leuchten zu bringen. Eine warme Geschichte zum Zuhören und Einschlafen.',
  'Kinderhörbuch',
  'https://pub-c96216cb10da46cdb69f5cdbc44b742c.r2.dev/hoerbucher/Der-kleine-Hueter-der-zwoelf-Sternenlichter.mp3',
  0, 'EUR', 1182,
  array['Kostenlos für alle','Für Kinder von 5 bis 11 Jahren','Ruhiges Einstiegsritual mit Atmen und Ankommen','Sanfte Musik mit Glockenspiel'],
  'Audio-Hinweis: Gesprochen von Lisa Ragusa, Hintergrundmusik mit KI-Unterstützung erstellt.',
  null, null, true
)
on conflict (id) do nothing;
