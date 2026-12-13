# Webhooks design

`design.md` is the design for outgoing webhooks to partners, written before implementation. The partner contract requires that every event is delivered at least once, that a partner can verify a request comes from us, that events for one order arrive in the order they happened, and that partner secrets are readable only by the delivery service.
