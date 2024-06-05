const {SignUpUser,SigninUser,GoogleAuth}=require('../controllers/AuthUser')
const express=require("express")
const router=express.Router()

router.post('/signup',SignUpUser)
router.post('/signin',SigninUser)
router.post('/google-auth',GoogleAuth)

module.exports=router