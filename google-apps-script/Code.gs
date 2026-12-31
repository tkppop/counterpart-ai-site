/**
 * Counterpart Booking Intake — Google Apps Script Web App
 *
 * What this script does on every "Book a 15-Min Call" form submission:
 *   1. Creates (if needed) a formatted "Booking Requests" tab in your Google Sheet
 *   2. Appends the lead row safely (with LockService concurrency protection)
 *   3. Emails you immediately via Gmail with Reply-To set to the prospect's email
 *   4. Optionally emails an instant confirmation + Google Calendar booking link to the prospect
 *
 * Setup (takes ~2 minutes):
 *   1. Create a Google Sheet (e.g., "Counterpart Leads").
 *   2. Open Extensions -> Apps Script, delete any starter code, and paste this entire file.
 *   3. (Optional) Open Project Settings -> Script Properties and add:
 *        - NOTIFICATION_EMAIL     (defaults to your Google account email if omitted)
 *        - CALENDAR_BOOKING_URL   (your Google Calendar Appointment Schedule URL, optional)
 *        - WEBHOOK_SECRET         (optional shared secret matching GOOGLE_SCRIPT_SECRET)
 *        - SEND_PROSPECT_RECEIPT  ("true" to email prospects an instant receipt, default "true")
 *   4. Select `testSetup` in the toolbar and click Run once to authorize Sheets & Gmail.
 *   5. Click Deploy -> New deployment -> Type: Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   6. Copy the Web app URL (ends in /exec) and set it as `GOOGLE_SCRIPT_WEBHOOK_URL`
 *      in Vercel or Cloudflare Pages environment variables.
 */

var SHEET_NAME = 'Booking Requests';
var HEADERS = [
  'Timestamp (UTC)',
  'Status',
  'Full Name',
  'Work Email',
  'Phone',
  'Company',
  'Primary Agent',
  'Note',
  'Source URL',
];

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#09090B');
    headerRange.setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, HEADERS.length, 180);
    sheet.setColumnWidth(8, 320);
  }

  return sheet;
}

function doGet() {
  return jsonOut_({ ok: true, service: 'counterpart-booking-webhook' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonOut_({ ok: false, error: 'Busy, please retry' });
  }

  try {
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);

    var props = PropertiesService.getScriptProperties();
    var expectedSecret = (props.getProperty('WEBHOOK_SECRET') || '').trim();
    if (expectedSecret && payload.secret !== expectedSecret) {
      return jsonOut_({ ok: false, error: 'Unauthorized' });
    }

    var name = String(payload.name || '').trim();
    var email = String(payload.email || '').trim();
    var phone = String(payload.phone || '').trim();
    var company = String(payload.company || '').trim();
    var agent = String(payload.agent || 'Not sure yet — help me choose').trim();
    var note = String(payload.note || '').trim();
    var sourceUrl = String(payload.sourceUrl || '').trim();
    var submittedAt = String(payload.submittedAt || new Date().toISOString()).trim();

    if (!name || !email || !company) {
      return jsonOut_({ ok: false, error: 'Missing required fields' });
    }

    // 1. Append lead to Google Sheets
    var sheet = getOrCreateSheet_();
    sheet.appendRow([submittedAt, 'New', name, email, phone, company, agent, note, sourceUrl]);

    // 2. Notify owner via Gmail
    var ownerEmail =
      (props.getProperty('NOTIFICATION_EMAIL') || '').trim() ||
      Session.getEffectiveUser().getEmail();
    var calendarUrl = (props.getProperty('CALENDAR_BOOKING_URL') || '').trim();

    if (ownerEmail) {
      var ownerSubject = '[Counterpart] 15-Min Call Request: ' + company + ' (' + name + ')';
      var ownerBody = [
        'New 15-minute call request from the Counterpart website:',
        '',
        'Name:           ' + name,
        'Work Email:     ' + email,
        'Phone:          ' + (phone || '—'),
        'Company:        ' + company,
        'Primary Agent:  ' + agent,
        'Note:           ' + (note || '—'),
        'Submitted At:   ' + submittedAt,
        'Source URL:     ' + (sourceUrl || '—'),
        '',
        'Hit Reply to email ' + name + ' directly.',
      ].join('\n');

      MailApp.sendEmail({
        to: ownerEmail,
        replyTo: email,
        subject: ownerSubject,
        body: ownerBody,
      });
    }

    // 3. Optional instant receipt to prospect
    var sendReceipt = (props.getProperty('SEND_PROSPECT_RECEIPT') || 'true').toLowerCase() === 'true';
    if (sendReceipt && email) {
      var prospectLines = [
        'Hi ' + name + ',',
        '',
        'Thanks for reaching out to Counterpart. We received your request for a 15-minute call regarding:',
        '• Focus: ' + agent,
        '• Company: ' + company,
        '',
      ];

      if (calendarUrl) {
        prospectLines.push('Want to skip the email back-and-forth? Pick a 15-minute slot directly here:');
        prospectLines.push(calendarUrl);
        prospectLines.push('');
      } else {
        prospectLines.push("We'll reply with a couple of quick calendar options within one business day.");
        prospectLines.push('');
      }

      prospectLines.push('— Counterpart');

      MailApp.sendEmail({
        to: email,
        subject: 'We received your Counterpart call request',
        body: prospectLines.join('\n'),
        name: 'Counterpart',
      });
    }

    return jsonOut_({ ok: true, saved: true });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Run this function once in the Apps Script editor to create the formatted sheet
 * and authorize Google Sheets + Gmail permissions before deploying.
 */
function testSetup() {
  var sheet = getOrCreateSheet_();
  Logger.log('Sheet ready: ' + sheet.getParent().getUrl());
  Logger.log('Notification email: ' + Session.getEffectiveUser().getEmail());
}
