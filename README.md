# SolidPing TypeScript SDK

Official TypeScript SDK for [SolidPing](https://www.solidping.io), for Node, Deno and Bun: manage
checks, incidents and status pages without writing HTTP calls.

Work in progress, not published yet. The target is described in
[fclairamb/solidping#1117](https://github.com/fclairamb/solidping/issues/1117).

```bash
npm install solidping
```

```ts
import SolidPing from 'solidping';

const sp = new SolidPing(); // reads SOLIDPING_URL, SOLIDPING_ORG, SOLIDPING_TOKEN

const check = await sp.checks.create({ name: 'Website', config: { url: 'https://acme.com' } });
console.log(check.slug, check.status);
```

## License

MIT
