const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
require("dotenv").config();

//middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.8lttcwc.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const lostAndFoundCollection = client
      .db("whereIsIt")
      .collection("lost_And_FoundItem");

    const recoveredItemsCollection = client
      .db("whereIsIt")
      .collection("recoveredItems");

    //lost and found item related api
    app.get("/allPost", async (req, res) => {
      const result = await lostAndFoundCollection.find().toArray();
      res.send(result);
    });

    //find single post
    app.get("/allPost/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await lostAndFoundCollection.findOne(query);
      res.send(result);
    });
    //find my post
    app.get("/myPost", async (req, res) => {
      const email = req.query.email;
      const query = { "contact.email": email }; 
      const result = await lostAndFoundCollection.find(query).toArray();
      res.send(result);
    });

    //post lost and found item
    app.post("/allPost", async (req, res) => {
      const postData = req.body;
      const result = await lostAndFoundCollection.insertOne(postData);
      res.send(result);
    });
    //post recovered item on database
    app.post("/recoveredItems", async (req, res) => {
      const recoveryData = req.body;
      const result = await recoveredItemsCollection.insertOne(recoveryData);
      res.send(result);
    });

    // Mark item as recovered
    app.patch("/allPost/:id", async (req, res) => {
      const id = req.params.id;

      const { recovered, recoveredLocation, name } = req.body;

      const filter = { _id: new ObjectId(id) };
      const updateDoc = {
        $set: {
          recovered: recovered,
          recoveredLocation: recoveredLocation,
          name: name,
        },
      };

      const result = await lostAndFoundCollection.updateOne(filter, updateDoc);
      res.send(result);
    });

    //delete post
    app.delete("/allPost/:id",async(req,res)=>{
      const id=req.params.id;
      const query={_id:new ObjectId(id)}
      const result=await lostAndFoundCollection.deleteOne(query);
      res.send(result)
    })

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Server is running");
});

app.listen(port, () => {
  console.log(`Server is running on ${port}`);
});
