# Feature: Profile photo upload

**Status:** Draft
**Created:** 2026-11-12
**Updated:** 2026-11-13

## Overview

Profiles show initials only, so people with the same initials are hard to tell apart in comment threads. This feature lets a user upload a profile photo, which then replaces the initials wherever their avatar appears.

## Scope

| In Scope | Out of Scope |
|----------|--------------|
| Uploading a photo from the profile page | Image cropping and editing |
| Removing the photo | Photos for teams or groups |
| Showing the photo wherever the avatar appears | Importing photos from other services |

## Requirements

| ID | Requirement | Priority | Notes |
|----|-------------|----------|-------|
| R-01 | The profile page shall offer an "Upload photo" button. | Must | |
| R-02 | The upload shall accept JPEG and PNG files up to 5 MB. | Must | |
| R-03 | A file of another type or over 5 MB shall be rejected with a message naming the allowed types and size. | Must | |
| R-04 | The stored photo shall be scaled to 256 x 256 pixels, keeping its aspect ratio and centring it on a white background. | Must | |
| R-05 | After a successful upload, every avatar of the user shall show the photo after a page reload. | Must | |
| R-06 | The user shall be able to remove the photo, after which avatars show initials again. | Should | |
| R-07 | If the upload fails, the profile page shall keep the previous avatar and show "Upload failed - try again". | Must | |
| R-08 | The user shall be able to crop the photo to a square before saving it. | Should | |

## Design Notes

- Photos are stored with the existing file storage service, under the user's ID.
- Avatars read a cached URL, so a reload is enough to show the new photo.

## Acceptance Checklist

- [ ] R-01: The profile page shows the "Upload photo" button to the signed-in user.
- [ ] R-02: A 4 MB JPEG and a 1 MB PNG both upload.
- [ ] R-03: A 6 MB JPEG and a 1 MB GIF are both rejected with the message naming JPEG, PNG, and 5 MB.
- [ ] R-04: A 1200 x 800 upload is stored as 256 x 256 with white bands above and below.
- [ ] R-05: After upload and reload, the comment list and the header show the photo.
- [ ] R-06: After removal and reload, the header shows initials.
- [ ] R-07: With the storage service stopped, the old avatar stays and the failure message shows.
- [ ] R-08: Cropping a 1200 x 800 photo to a square saves an 800 x 800 image before scaling.
- [ ] No regressions on the profile page.

## References

- File storage service
