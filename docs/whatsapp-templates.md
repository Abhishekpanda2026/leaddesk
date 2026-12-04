# WhatsApp Cloud API Templates for LeadDesk

Submit all four templates below in **Meta Business Manager → WhatsApp Manager → Message Templates**.

## Submission Checklist
- **Category:** `UTILITY` (transactional notifications & requested callbacks; avoid marketing language)
- **Languages:** `English (en)`
- **Header / Footer / Buttons:** None required for v1 (body text only)
- **Important Meta Rules:**
  - Do not start or end any template directly with a `{{n}}` variable.
  - Provide realistic sample values for every `{{n}}` variable when submitting in WhatsApp Manager.

---

## 1. `new_lead_alert`
- **Recipient:** Business owner (`tenants.owner_whatsapp`)
- **Category:** `UTILITY`
- **Language:** `en`
- **Body:**
  ```text
  New enquiry received: {{1}} ({{2}}). Course: {{3}}. Source: {{4}}. Please call quickly from LeadDesk.
  ```
- **Variables & Sample Values:**
  - `{{1}}` (`lead_name`): `Aarav Sharma`
  - `{{2}}` (`phone`): `+919876543210`
  - `{{3}}` (`course`): `NEET 2027`
  - `{{4}}` (`source`): `Facebook Ad`

---

## 2. `lead_auto_reply`
- **Recipient:** Student / Lead (`leads.phone`)
- **Category:** `UTILITY`
- **Language:** `en`
- **Body:**
  ```text
  Hi {{1}}, thanks for your interest in {{2}}. Our team has received your enquiry and will call you shortly.
  ```
- **Variables & Sample Values:**
  - `{{1}}` (`student_name`): `Aarav Sharma`
  - `{{2}}` (`business_name`): `Apex Coaching`

---

## 3. `stale_lead_reminder`
- **Recipient:** Business owner (`tenants.owner_whatsapp`)
- **Category:** `UTILITY`
- **Language:** `en`
- **Body:**
  ```text
  Reminder from LeadDesk: You have {{1}} new enquiries waiting for a call. Open your dashboard to follow up now.
  ```
- **Variables & Sample Values:**
  - `{{1}}` (`uncalled_count`): `4`

---

## 4. `weekly_report`
- **Recipient:** Business owner (`tenants.owner_whatsapp`)
- **Category:** `UTILITY`
- **Language:** `en`
- **Body:**
  ```text
  Weekly LeadDesk summary: {{1}} new leads received, {{2}} leads called, and {{3}} admissions confirmed this week.
  ```
- **Variables & Sample Values:**
  - `{{1}}` (`leads_count`): `28`
  - `{{2}}` (`calls_count`): `25`
  - `{{3}}` (`admissions_count`): `7`
