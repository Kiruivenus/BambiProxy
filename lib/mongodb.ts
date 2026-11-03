import { MongoClient, type Db } from "mongodb"

const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  family: 4, // Enforce IPv4 to avoid Windows Node 24 DNS resolution errors
}

let client: MongoClient | null = null
let clientPromise: Promise<MongoClient> | null = null

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

function getClientPromise(): Promise<MongoClient> {
  if (!process.env.MONGODB_URI) {
    throw new Error("Please add your MongoDB URI to .env")
  }

  if (clientPromise) {
    return clientPromise
  }

  const newClient = new MongoClient(process.env.MONGODB_URI, options)
  client = newClient

  const p = newClient.connect().catch((err) => {
    // If connection rejects, reset cache so subsequent attempts can reconnect
    clientPromise = null
    client = null
    if (typeof global !== "undefined" && global._mongoClientPromise) {
      global._mongoClientPromise = undefined
    }
    throw err
  })

  if (process.env.NODE_ENV === "development") {
    global._mongoClientPromise = p
  }
  clientPromise = p

  return p
}

export async function getDb(): Promise<Db> {
  try {
    const activeClient = await getClientPromise()
    const uri = process.env.MONGODB_URI || ""
    const dbMatch = uri.match(/\/([^/?]+)(\?|$)/)
    const dbName = dbMatch && dbMatch[1] ? dbMatch[1] : "BambiProxy"
    return activeClient.db(dbName)
  } catch (err) {
    // Reset cached promise on failure
    clientPromise = null
    client = null
    if (typeof global !== "undefined" && global._mongoClientPromise) {
      global._mongoClientPromise = undefined
    }
    throw err
  }
}

export async function generateUnique4DigitCode(db: Db): Promise<string> {
  let attempts = 0
  while (attempts < 10000) {
    const code = Math.floor(Math.random() * 10000).toString().padStart(4, "0")
    const exists = await db.collection("purchases").findOne({ uniqueCode: code })
    if (!exists) {
      return code
    }
    attempts++
  }
  throw new Error("Unable to generate a unique 4-digit code")
}

export { getClientPromise }
