// Pet name storage: MongoDB when MONGO_URL is set, otherwise in memory (used by tests).
const { MongoClient, ObjectId } = require('mongodb');

const clean = (n) => ({ id: String(n._id), name: n.name, species: n.species, votes: n.votes, createdAt: n.createdAt });

function memoryStore() {
  const names = []; let seq = 0;
  return {
    kind: 'memory',
    async ping() { return true; },
    async list(sort) {
      const out = [...names].sort(sort === 'new' ? (a, b) => b.createdAt - a.createdAt : (a, b) => b.votes - a.votes || b.createdAt - a.createdAt);
      return out.map(clean);
    },
    async add(name, species) {
      if (names.some((n) => n.key === name.toLowerCase())) return null;
      const n = { _id: String(++seq), key: name.toLowerCase(), name, species, votes: 1, createdAt: Date.now() };
      names.push(n); return clean(n);
    },
    async vote(id) {
      const n = names.find((x) => x._id === id); if (!n) return null;
      n.votes += 1; return clean(n);
    },
  };
}

function mongoStore(url) {
  const client = new MongoClient(url, { serverSelectionTimeoutMS: 3000 });
  const ready = client.connect().then(async () => {
    const col = client.db().collection('names');
    await col.createIndex({ key: 1 }, { unique: true });
    return col;
  });
  ready.catch(() => {});
  const col = () => ready.then((c) => c);
  return {
    kind: 'mongodb',
    async ping() { await ready; await client.db().command({ ping: 1 }); return true; },
    async list(sort) {
      const s = sort === 'new' ? { createdAt: -1 } : { votes: -1, createdAt: -1 };
      return (await (await col()).find().sort(s).limit(60).toArray()).map(clean);
    },
    async add(name, species) {
      try {
        const n = { key: name.toLowerCase(), name, species, votes: 1, createdAt: Date.now() };
        const r = await (await col()).insertOne(n);
        return clean({ ...n, _id: r.insertedId });
      } catch (e) { if (e.code === 11000) return null; throw e; }
    },
    async vote(id) {
      if (!ObjectId.isValid(id)) return null;
      const r = await (await col()).findOneAndUpdate({ _id: new ObjectId(id) }, { $inc: { votes: 1 } }, { returnDocument: 'after' });
      return r ? clean(r) : null;
    },
  };
}

module.exports = { memoryStore, createStore: (env = process.env) => (env.MONGO_URL ? mongoStore(env.MONGO_URL) : memoryStore()) };
