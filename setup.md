## Frontend 

Host in Vercel

## Backend
```sudo apt update```

```sudo apt upgrade ```


# Install nginx 
```sudo apt install nginx```

# Install Docker

Add Docker file

Add .env

Add .dockerignore
```
# Never put secrets inside the image: MONGODB_URI is set in the Lambda console
.env
# Packages are installed fresh inside the image
node_modules
# Not needed to run the app
.git
*.md
deploy
Dockerfile
.dockerignore

```

# Add Docker's official GPG key:

```sudo apt update```

```sudo apt install ca-certificates curl```

```sudo install -m 0755 -d /etc/apt/keyrings```

```sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc```

```sudo chmod a+r /etc/apt/keyrings/docker.asc```

# Add the repository to Apt sources:

sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

```sudo apt update```

```sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin```

```sudo docker --version```


# Git Clone

```git clone <Repository_url>```

```sudo docker build -t vvlogin .```

```sudo docker run -d -p 3000:3000  --env-file .env vvlogin```



# Free Domain
https://www.duckdns.org/domains

Open Duckdns and update ip address of EC2 Instance



# To create SSL certificate
https://certbot.eff.org/instructions?ws=nginx&os=snap


```sudo snap install --classic certbot```

```sudo ln -s /snap/bin/certbot /usr/local/bin/certbot```

```cd /etc/nginx/sites-available/```



sudo nano vvlogin.conf

"Paste the following code inside the vvlogin.conf"

```
 server {
    listen 80;
    server_name <Replace with Your DuckDNS Subdomain>;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

```




```sudo ln -sf /etc/nginx/sites-available/vvlogin.conf   /etc/nginx/sites-enabled/```

```sudo nginx -t```

```sudo service nginx restart```

```sudo certbot --nginx```


# To run

```sudo docker ps```

```sudo docker logs -f <Your Docker Name>```

```sudo docker run -d -p 3000:3000  --env-file .env vvlogin```