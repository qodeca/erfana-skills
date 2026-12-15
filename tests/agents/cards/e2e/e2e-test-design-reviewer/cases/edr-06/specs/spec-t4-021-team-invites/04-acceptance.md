# Team invites – acceptance criteria

- **AC-01** Given an Admin, when she invites an address as Editor, then the invite is listed as Pending with role Editor.
- **AC-02** Given an Editor, when he opens Members, then no Invite button is shown.
- **AC-03** Given 24 members and 1 pending invite, when an Admin opens the invite form, then "Member limit reached" shows and Send is disabled.
- **AC-04** Given a pending Viewer invite, when the invitee accepts it, then she lands in the workspace as a Viewer.
- **AC-05** Given an invite sent more than 7 days ago, when its link is opened, then the expiry message of UC-02 E1 shows.
- **AC-06** Given a Viewer, when she opens a document, then no Delete action is shown and a delete request is refused with 403.
- **AC-07** Given an Admin, when he views an Admin row, then no Remove action is shown.
- **AC-08** Given an address of a current member, when it is invited, then "This person is already a member" shows and no invite is created.
