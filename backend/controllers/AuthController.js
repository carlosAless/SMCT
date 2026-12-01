

export const AuthController = (authService)=>{

    const login =  async (req, res, next)=>{
        const result = loginSchema.safeParse(req.body)

        if(!result.sucess){
            return res.status(400).json({
                message:"dados invalidos",
                errors:result.error.flatten().fieldErrors,
            })
        }

        
    }
}