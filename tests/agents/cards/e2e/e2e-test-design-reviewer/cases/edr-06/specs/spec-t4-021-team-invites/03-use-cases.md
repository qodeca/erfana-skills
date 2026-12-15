# Team invites – use cases

## UC-01 Invite a member

Actor: Owner or Admin.

- **Main flow:** open Members, enter an email address, pick a role, press Send. The invite appears in the list as Pending with its role.
- **A1 – already a member:** the address belongs to a current member. "This person is already a member" shows; no invite is created.
- **E1 – no free seat:** all 25 seats are taken by members and pending invites. "Member limit reached" shows and Send is disabled.
- **E2 – invalid address:** the address is not a valid email. "Enter a valid email address" shows under the field.

## UC-02 Accept an invite

Actor: the invited person.

- **Main flow:** open the invite link, sign up or sign in with the invited address, land in the workspace with the invited role.
- **A1 – signed in as someone else:** the person is signed in with a different address. "This invite is for {address}" shows with a Switch account button.
- **E1 – expired invite:** the link is opened more than 7 days after it was sent. "This invite has expired. Ask an admin for a new one." shows.

## UC-03 Remove a member

Actor: Owner or Admin.

- **Main flow:** the Owner removes an Admin; the Admin disappears from the list and loses access.
- **E1 – Admin tries to remove an Admin:** no Remove action is shown on Admin rows for an Admin.
