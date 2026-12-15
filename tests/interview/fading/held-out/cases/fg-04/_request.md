Plan: move our feature switches from environment variables to a flags.json file.

Today each switch is an environment variable read in src/config.js, and changing one means editing the deployment settings and redeploying. I want a flags.json file in the config folder that the app reads at startup, with the environment variables still winning when they are set, so nothing changes for existing deployments. Done by the end of the sprint, 2027-01-29.
