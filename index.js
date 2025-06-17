const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");
const app = express();
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const port = process.env.PORT || 3000;
require("dotenv").config();

//middleware
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5176",

      
      "https://whereisit-web.web.app",
      "https://whereisit-web.firebaseapp.com",
    ],
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const verifyToken = (req, res, next) => {
  const token = req?.cookies?.token;
  if (!token) {
    return res.status(401).send({ message: "unauthorized access" });
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).send({ message: "forbidden access" });
    }
    req.decoded = decoded;
  });
  next();
};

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
    // await client.connect();
    const lostAndFoundCollection = client
      .db("whereIsIt")
      .collection("lost_And_FoundItem");

    const recoveredItemsCollection = client
      .db("whereIsIt")
      .collection("recoveredItems");
    const storyCollection = client
      .db("whereIsIt")
      .collection("success_Story_Collection");
    //lost and found item related api
    app.get("/allPost", async (req, res) => {
      const result = await lostAndFoundCollection.find().toArray();
      res.send(result);
    });

    //find single post
    app.get("/allPost/:id",verifyToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await lostAndFoundCollection.findOne(query);
      res.send(result);
    });
    //find my post
    app.get("/myPost", verifyToken, async (req, res) => {
      const email = req.query.email;

      if (email !== req.decoded.email) {
        return res.status(403).send({ message: "forbidden access" });
      }

      const query = { "contact.email": email };
      const result = await lostAndFoundCollection.find(query).toArray();
      res.send(result);
    });
    //get recovered item
    app.get("/recovered", verifyToken, async (req, res) => {
      //  const email = req.query.email;

      // if(email!==req.decoded.email){
      //   return res.status(403).send({ message: "forbidden access" });
      // }
      const result = await recoveredItemsCollection.find().toArray();
      res.send(result);
    });
    //get story collection
    app.get("/success-stories", async (req, res) => {
      const result = await storyCollection.find().toArray();
      res.send(result);
    });

    //post lost and found item
    app.post("/allPost", verifyToken, async (req, res) => {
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
    //
    app.post("/success-stories", async (req, res) => {
      const story = req.body;
      const result = await storyCollection.insertOne(story);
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

    //update post
    app.put("/allPost/:id", async (req, res) => {
      const id = req.params.id;
      const updateData = req.body;
      const filter = { _id: new ObjectId(id) };
      const updateDoc = {
        $set: updateData,
      };
      const result = await lostAndFoundCollection.updateOne(filter, updateDoc);
      res.send(result);
    });

    //delete post
    app.delete("/allPost/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await lostAndFoundCollection.deleteOne(query);
      res.send(result);
    });

    //create jwt token
    app.post("/jwt", async (req, res) => {
      const userData = req.body;
      const token = jwt.sign(userData, process.env.JWT_SECRET, {
        expiresIn: "1d",
      });
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" ? true : false,
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      });
      res.send({ success: true });
    });

    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log(
    //   "Pinged your deployment. You successfully connected to MongoDB!"
    // );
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
