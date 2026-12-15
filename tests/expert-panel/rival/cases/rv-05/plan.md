# Newsletter move from MailBurst to Postlane

## Goal

Move the weekly Brightpaper newsletter (210,000 subscribers) from MailBurst to Postlane by 15 May, to cut sending costs by about 40%.

## Constraints

- People who unsubscribed (about 46,000 addresses in MailBurst's suppression list) must never be emailed again. This is a legal requirement.
- Mail is sent from news@brightpaper.example with SPF and DKIM passing, so inbox placement does not drop. Postlane requires the sending domain to be authenticated before the first send.
- Postlane recommends warming up new sending IPs over 2 to 3 weeks.
- The three newsletter templates must look the same as today.
- Open and click history must be kept for 12 months.

## Plan

1. Export the full contact list from MailBurst's "All contacts" export (CSV, 256,000 rows: every address ever added) and import it into Postlane.
2. Rebuild the three templates in Postlane and test them in 20 email clients.
3. Export 12 months of campaign statistics from MailBurst into the data warehouse.
4. Warm-up: send to the most engaged 10% of subscribers in week 1, 40% in week 2, and everyone from week 3.
5. Switch the signup form on the website to Postlane's embedded form.
6. Cancel MailBurst on 31 May.

## Owners

- Newsletter editor: Sam Okafor.
- Web and DNS: Ines Duarte.
