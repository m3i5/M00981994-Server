const express = require("express");
const app = express();
const cors = require("cors");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config({ path: "./config.env" });

const port = process.env.PORT || 3000;
//MONGO DB

const uri =
  process.env.MONGODB_PREFIX +
  process.env.MONGODB_USERNAME +
  ":" +
  process.env.MONGODB_PASSWORD +
  process.env.MONGODB_URL;
const client = new MongoClient(uri);

const db = client.db("TutorSite");

//Serving static files
const publicPath = path.resolve(__dirname, "images");
app.use("/images", express.static(publicPath));
app.use("/images", function (request, response) {
  response.status(404).send("Image Not Found");
});

app.use(express.json());
app.use(cors());

//Logger
app.use(function (req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();
});

//Get all the lessons
app.get("/lessons", async function (req, res) {
  let collection = await db.collection("Lessons");
  let results = await collection.find({}).toArray();
  res.send(results);
});

//Send order to database
app.post("/orders", async function (req, res) {
  console.log("New order received: ", req.body);
  let collection = await db.collection("Orders");
  let result = await collection.insertOne(req.body);
  res.send(result);
});

//Update lesson quantity
app.put("/lessons/:_id", async function (req, res) {
  let collection = await db.collection("Lessons");

  const query = { _id: new ObjectId(req.params._id) };
  const updates = { $set: req.body };

  result = await collection.updateOne(query, updates);
  res.send(result);
  console.log(result);
});


// app.delete("/orders/:_id", async function(req, res) {
//   const query = { _id: new ObjectId(req.params._id) };
//   let collection = await db.collection("Orders");
//   let result = await collection.deleteOne(query);
//   console.log(result);
//   res.send(result).status(200);
// })

//Get all time lesson purchases
app.get("/enrolment/:lessonid", async function (req, res) {

  let lessonId = Number(req.params.lessonid);

  if (isNaN(lessonId)){
    res.status(400).send("Invalid lesson ID")
  }

  let collection = await db.collection("Orders");
  let ordersPlaced = await collection.find({}).toArray();
  let lessonsPurchased = 0;

  ordersPlaced.forEach((order) => {
    if(Array.isArray(order.cartContent)) {
      order.cartContent.forEach((item) => {
        if (item.id === lessonId){
          lessonsPurchased += item.quantity
        }
      });
    }
  });

  res.status(200).json({
    lessonId: lessonId,
    totalPurchased: lessonsPurchased
  })
})

app.get("/search", async function(req,res) {
  let searchQuery = (req.query.q).toLocaleLowerCase().trim();

  let collection = await db.collection("Lessons")
  let allLessons = await collection.find({}).toArray();

  //If query is empty, return all lessons like GET /lessons
  if(!searchQuery) return res.send(allLessons);

  let matchingLessons = [];

  for (let i=0; i < allLessons.length; i++){
    let lesson = allLessons[i];

    let subject = String(lesson.subject).toLowerCase();
    let tutor = String(lesson.tutor).toLowerCase();
    let location = String(lesson.location).toLowerCase();
    let price = String(lesson.price).toLowerCase();
    let quantity = String(lesson.subject).toLowerCase();

    if (
      subject.includes(searchQuery) ||
      tutor.includes(searchQuery) ||
      location.includes(searchQuery) ||
      price.includes(searchQuery) ||
      quantity.includes(searchQuery)
    ) matchingLessons.push(lesson);
  }
  res.send(matchingLessons)
})

//Get all tutors for dropdown
//Could be implemented in frontend only
app.get("/tutors", async function (req, res) {
  let collection = await db.collection("Lessons");
  let allLessons = await collection.find({}).toArray();

  let tutors = [];

  for (let i=0; i< allLessons.length; i++){
    let tutorName = allLessons[i].tutor;
    if (tutorName && !tutors.includes(tutorName)){
      tutors.push(tutorName);
    }
  }

  res.send(tutors);
})

//Unrecognised request
app.use(function (req, res) {
  res.status(404).send("404: Not Found");
});

//Starting the server
app.listen(port, function () {
  console.log("App started on port" + port);
});
