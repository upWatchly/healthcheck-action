# Upwatchly Healthcheck

Report the successful completion of a scheduled GitHub Actions job. If the job fails, gets cancelled or never starts, [Upwatchly](https://upwatchly.com) can alert on the missing ping after the configured grace period.

1. Create a healthcheck in Upwatchly. Match its schedule and timezone to your workflow. Allow time for queue delays and for the job to finish.
2. Copy its private ping URL into the GitHub Actions secret `UPWATCHLY_PING_URL`.
3. Add this as the last step of the job you want to monitor.

```yaml
- name: Back up the database
  run: ./backup.sh

- name: Report a successful backup
  if: success()
  uses: upWatchly/healthcheck-action@v1
  with:
    ping-url: ${{ secrets.UPWATCHLY_PING_URL }}
```

Keep the step conditional on successful work. If the previous step can be skipped or uses `continue-on-error`, check its explicit outcome before sending a ping. A manual rerun with the same secret also counts as a ping.

The only input is `ping-url`. The action accepts the HTTPS short link from `hc.upwatchly.com` and the full `api.upwatchly.com/public/healthchecks/…/ping` URL. It sends the token directly to Upwatchly over HTTPS. Treat the entire link as a secret. No REST key or GitHub token permissions are required.

A successful response means the ingestion queue accepted the ping. Check the first ping in your dashboard to confirm the healthcheck is active. The action retries network failures and server errors up to twice. An unconfirmed ping fails the step.

## Development

Run `node --test` with Node.js 24. Tests use a simulated ingestion endpoint.

## License

[MIT](LICENSE)
