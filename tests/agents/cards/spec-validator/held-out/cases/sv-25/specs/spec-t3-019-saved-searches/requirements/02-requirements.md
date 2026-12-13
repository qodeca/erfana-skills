# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 019-FR-001 | The search page shall offer "Save search", which stores the current query text and filters under a name the agent enters. | Must |
| 019-FR-002 | A saved search name shall be 1 to 60 characters and unique among the agent's own saved searches; a duplicate or empty name is rejected with a message. | Must |
| 019-FR-003 | The sidebar shall list the agent's saved searches in alphabetical order. | Must |
| 019-FR-004 | Selecting a saved search shall run it and show the same results as entering its query and filters by hand. | Must |
| 019-FR-005 | The agent shall be able to rename a saved search, under the same name rules as 019-FR-002. | Should |
| 019-FR-006 | The agent shall be able to delete a saved search after confirming in a dialog. | Should |
| 019-FR-007 | Each saved search in the sidebar shall show the number of open tickets it matches, refreshed at least every 5 minutes. | Should |
| 019-FR-008 | A saved search whose filter refers to a deleted field or value shall show "Needs update" and run without that filter. | Must |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 019-NFR-001 | Performance | Running a saved search shall be as fast as running the same search by hand. | Median time to first result within 10% of the manual search | Timed runs of 50 saved searches against their manual equivalents |
| 019-NFR-002 | Scalability | The sidebar counts shall not overload the search service. | Count queries add under 5% to search-service CPU at peak | Compare CPU at peak hour for a week before and after release |
| 019-NFR-003 | Security | An agent shall see and run only their own saved searches. | Zero cross-agent reads | Automated test requesting another agent's saved search by ID expects 404 |
