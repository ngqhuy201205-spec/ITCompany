const authService = require("../services/auth.service")
const generateToken = require("../utils/jwt.util")

class AuthController{

    async register(req,res){

        try{

            const user = await authService.register(req.body)

            const token = generateToken(user)

            res.status(201).json({
                message:"Register success",
                token,
                user
            })

        }catch(error){

            res.status(400).json({
                message:error.message
            })

        }

    }

    async login(req,res){

        try{

            const user = await authService.login(req.body)

            const token = generateToken(user)

            res.json({
                message:"Login success",
                token,
                user
            })

        }catch(error){

            res.status(400).json({
                message:error.message
            })

        }

    }

}

module.exports = new AuthController()