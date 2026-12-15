# Floret Capitals Content Calendar

| Page | Link | What it's for |
| --- | --- | --- |
| **TV display** | **https://zafarsipra2614-cmyk.github.io/Content-Calendar/** | The office TV: the month on the left, upcoming content on the right. |
| **Edit** | **https://zafarsipra2614-cmyk.github.io/Content-Calendar/edit.html** | Opens the Google Sheet where the team plans posts. |

Posts live in a Google Sheet. There's no database to maintain, and nothing pauses.

## Connect the Google Sheet (one time)

1. Download [content-plan-template.xlsx](content-plan-template.xlsx) and upload it to Google Drive. Open it and choose **File → Save as Google Sheets**.
2. Share the Google Sheet with your team as **Editor**.
3. Click **File → Share → Publish to web**. Choose the **Content Plan** tab and **Comma-separated values (.csv)**, click **Publish**, and copy the link.
4. Open [config.js](config.js) in this repository, click the pencil icon, and paste:
   - the published CSV link into `sheetCsvUrl`;
   - the sheet's normal address (from the browser bar) into `sheetEditUrl`.
5. Click **Commit changes**. The TV and the edit page pick it up within a minute or two.

Keep the column names in row 4 and the tab name **Content Plan** as they are: the TV reads them.

## Using the sheet

- One post per row: **Date**, **Time** (optional), **What's being posted**, **Brand**, a ✓ under each platform, **Status**, and **Notes** (not shown on the TV).
- **Brand** is Floret Capitals or Flostocks. Flostocks posts are highlighted in green on the TV.
- **Status** is Pending, Scheduled or Uploaded.
- Changes reach the TV within a few minutes. Google refreshes published sheets on its own schedule.

## Setting up the office TV

1. Open the TV display link in the TV's web browser (or on a stick/PC connected to it).
2. Click once, or press **F**, to go full screen. The mouse pointer hides itself.
3. Leave it open. It checks the sheet every minute and rolls over to the new day at midnight. It reloads itself at 4am to pick up updates, and only when the site is reachable.
4. In the TV's own settings, turn off any sleep timer or screen saver.

The layout scales to any 16:9 screen, from 1080p to 4K.

## Troubleshooting

| TV footer says | What to do |
| --- | --- |
| **Google Sheet not connected** | Follow "Connect the Google Sheet" above. |
| **Reconnecting** | Check the TV's internet, and check the sheet is still published to the web. |
