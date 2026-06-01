import cookieParser from 'cookie-parser';
import express from 'express';
import { db, Users, Posts } from './models.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken'


const app = express();
const SECRET_KEY = 'abcdef123';

app.set('view engine', 'ejs');
app.use(express.urlencoded());
app.use(cookieParser());
app.use(express.static('./assets'));

app.get('/registration', (req, res)=>{
    res.render('registration', {error: null});
})

app.post('/registration', async (req, res)=>{
    try{
        const { username, password } = req.body;

        if(!username || !password) throw new Error('Заполните все поля!')

        const hashedPassword = await bcrypt.hash(password, 10)



        await Users.create({
            username,
            password: hashedPassword
        });

        res.redirect('/login');

    }catch(e){
        e.message === 'Validation error' ? res.render('registration', {error: 'Пользователь с таким именем уже зареган'}) : res.render('registration', {error: e.message});
        
    }
})

app.get('/login', (req, res)=>{
    res.render('login', {error: null});
})

app.post('/login', async (req, res)=>{
    try{
        const { username, password } = req.body;

        const user = await Users.findOne({ where: {username: username} });


        if(!user){
            return res.render('login', {error: 'Неверное имя пользователя или пароль'})
        }

        const validPassword = await bcrypt.compare(password, user.password);

        if(!validPassword){
            return res.render('login', {error: 'Неверное имя пользователя или пароль'})
        }

        const token = jwt.sign({ id: user.id }, SECRET_KEY, {expiresIn: '1h'});

        res.cookie('token', token, { httpOnly: true });

        res.redirect('/');

    }catch{
        res.render('login', {error: 'Ошибка сервера: ' + e.message})
    }
})

app.get('/logout', (req, res)=>{
    res.clearCookie('token');
    res.redirect('/login');
})

function checkAuth (req, res, next) {
    const token = req.cookies.token;
    console.log(token);
    if(!token){
        return res.redirect('/login');
    }

    try {
        
        const decoded = jwt.verify(token, SECRET_KEY);
        req.userId = decoded.id;

        next();

    } catch (e) {
        res.redirect('/login')
    }

}

async function checkAdmin (req, res, next){
    try {
        let user = await Users.findByPk(req.userId);
        if(user.isAdmin){
            next();
        }
    } catch (e) {
        res.redirect('/')
    }
    res.redirect('/')
}

app.get('/', checkAuth, async (req, res) =>{
    const user = await Users.findByPk(req.userId)
    const posts = await Posts.findAll({
        include: Users
    })
    res.render('index', {username: user.username, posts})
})

app.get('/profile', checkAuth, async(req, res)=>{
    const user = await Users.findByPk(req.userId);

    res.render('profile',{message: null, user, errors: null })
})

app.post('/profile', checkAuth, async (req, res) =>{
    const user = await Users.findByPk(req.userId);
    const { username, newPassword, oldPassword } = req.body;
    const errors = [];
    let message = ''
    if(user.username != username) {
        const candidate = await Users.findOne({where: {username}});
        if (candidate){
            errors.push('Данное имя пользователя занято');
        } else{
            user.username = username;
        }
    }

    if(newPassword && oldPassword){
        let isCorrectPassword = await bcrypt.compare(oldPassword, user.password);
        if(isCorrectPassword){
            user.password = await bcrypt.hash(newPassword, 10);
        } else{
            errors.push('Пароли не совпадают')
        }
        
    }

    if (errors.length < 1) {
        await user.save()
        message = 'Данные успешно обновлены'
        return res.render('profile', {message, errors: null, user})
    }

    res.render('profile', {message, errors, user})
})

app.get('/add-post', checkAuth, checkAdmin, async (req, res)=>{


    res.render('add-post', {message: null, error: null})
})

app.post('/add-post', checkAuth, checkAdmin, async (req, res)=>{
    const {title, description, img, text} = req.body;
    const {userId} = req;
    try {
        const post = await Posts.create({title, description, img, text, userId});
        if(post){
            return res.render('add-post', {message: 'Пост успешно добавлен', error: null})
        }
    } catch (e) {
        return res.render('add-post', {message: null, error: 'Ошибка при добавлении поста'})
    }

    res.render('add-post', {message: null, error: null})
})

app.get('/delete-post/:id', async (req, res)=>{
    let post_id = req.params.id;
    let isDeleted = await Posts.destroy({where: {id: post_id}})
    if(isDeleted){
        return res.redirect('/');
    }
})

db.sync().then(()=>{
    Users.findOne({where:{username: 'admin'}}).then((user)=>{
        if(!user.isAdmin){
            user.isAdmin = 1;
            user.save();
        }
    })
    app.listen(3000, console.log('Сервер запущен!'));
})